/**
 * LifeLink - Authentication Service
 * Implements user authentication, registration, session management, and JWT token issuance.
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const userRepository = require('../repositories/userRepository');
const tokenRevocationRepository = require('../repositories/tokenRevocationRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const { ROLES } = require('../constants/roles');

class AuthService {
  /**
   * Generate signed JWT token with reserved claim protection and unique JTI
   */
  generateToken(user, customClaims = {}) {
    if (!user || typeof user !== 'object') {
      throw new Error('Invalid user object provided for token generation.');
    }

    const roleName = typeof user.role === 'object' && user.role !== null ? user.role.name : user.role;

    if (!user.id || typeof user.id !== 'string') {
      throw new Error('Token generation failed: user.id is required and must be a string.');
    }
    if (!user.email || typeof user.email !== 'string') {
      throw new Error('Token generation failed: user.email is required and must be a string.');
    }

    const RESERVED_CLAIMS = new Set([
      'id', 'email', 'role', 'fullName',
      'hospitalId', 'activeHospitalId', 'hospitalName',
      'doctorId', 'ambulanceId',
      'jti', 'iat', 'exp', 'nbf', 'iss', 'aud', 'sub'
    ]);

    const sanitizedCustomClaims = {};
    if (customClaims && typeof customClaims === 'object') {
      for (const [key, value] of Object.entries(customClaims)) {
        if (!RESERVED_CLAIMS.has(key)) {
          sanitizedCustomClaims[key] = value;
        }
      }
    }

    const payload = {
      ...sanitizedCustomClaims,
      id: String(user.id),
      email: String(user.email).trim().toLowerCase(),
      role: roleName,
      fullName: user.fullName || null,
      hospitalId: user.hospitalId || null,
      activeHospitalId: user.activeHospitalId || user.hospitalId || null,
      hospitalName: user.hospitalName || null,
      doctorId: user.doctorId || null,
      ambulanceId: user.ambulanceId || null,
      jti: crypto.randomUUID(),
    };

    return jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    });
  }

  /**
   * Sanitize user object to remove password hash and internal fields
   */
  sanitizeUser(user) {
    if (!user) return null;
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  /**
   * User login with email and password
   */
  async login(email, password, ipAddress = '127.0.0.1') {
    if (!email || !password) {
      throw { statusCode: 400, message: 'Email and password are required.' };
    }

    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw { statusCode: 401, message: 'Invalid email or password.' };
    }

    // In production mode, strictly reject pre-seeded demo accounts
    const DEMO_EMAILS = new Set([
      'citizen.rohan@lifelink.org',
      'admin.aiims@lifelink.org',
      'dr.vikram@aiims.edu',
      'driver.suraj@lifelink.org',
      'superadmin@lifelink.gov.in',
    ]);

    if (config.nodeEnv === 'production' && (user.is_demo_account || user.isDemoAccount || DEMO_EMAILS.has(user.email.toLowerCase()))) {
      throw {
        statusCode: 403,
        message: 'Pre-seeded demo accounts are strictly disabled in production mode. Please sign in with production credentials.',
      };
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw { statusCode: 401, message: 'Invalid email or password.' };
    }

    const token = this.generateToken(user);

    // Audit log successful login
    await auditLogRepository.create({
      userId: user.id,
      userName: user.fullName,
      role: user.role,
      action: 'USER_LOGIN',
      resourceType: 'AUTH',
      resourceId: user.id,
      details: `Successful login for ${user.email} (${user.role})`,
      ipAddress,
    });

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Public registration - strictly hardcodes role to 'USER'
   */
  async register(data, ipAddress = '127.0.0.1') {
    const { email, password, fullName, phone, medicalProfile } = data;

    if (!email || !password || !fullName) {
      throw { statusCode: 400, message: 'Email, password, and full name are required.' };
    }

    if (password.length < 8) {
      throw { statusCode: 400, message: 'Password must be at least 8 characters in length.' };
    }

    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      throw { statusCode: 409, message: 'An account with this email address already exists.' };
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Role is strictly hardcoded to USER for public registration
    const newUser = await userRepository.create({
      email: email.trim().toLowerCase(),
      passwordHash,
      fullName: fullName.trim(),
      phone: phone || null,
      role: ROLES.USER,
      medicalProfile: medicalProfile || {
        bloodGroup: null,
        allergies: null,
        chronicConditions: null,
        dateOfBirth: null,
        gender: null,
        emergencyContactName: null,
        emergencyContactPhone: null,
        consentFamilyAlert: false,
      },
      savedHospitals: [],
    });

    const token = this.generateToken(newUser);

    // Audit log registration
    await auditLogRepository.create({
      userId: newUser.id,
      userName: newUser.fullName,
      role: newUser.role,
      action: 'USER_REGISTER',
      resourceType: 'AUTH',
      resourceId: newUser.id,
      details: `New citizen registration for ${newUser.email}`,
      ipAddress,
    });

    return {
      token,
      user: this.sanitizeUser(newUser),
    };
  }

  /**
   * Logout - revokes the current JWT token
   */
  async logout(token, user, ipAddress = '127.0.0.1') {
    if (token) {
      await tokenRevocationRepository.revoke(token);
      try {
        const decoded = jwt.decode(token);
        if (decoded && decoded.jti) {
          await tokenRevocationRepository.revoke(decoded.jti, decoded.exp ? decoded.exp * 1000 : null, 'LOGOUT', user?.id);
        }
      } catch (err) {
        // Ignore decode error on logout
      }
    }

    if (user) {
      await auditLogRepository.create({
        userId: user.id,
        userName: user.fullName || 'User',
        role: user.role || 'USER',
        action: 'USER_LOGOUT',
        resourceType: 'AUTH',
        resourceId: user.id,
        details: `Session invalidated for user ${user.id}`,
        ipAddress,
      });
    }

    return true;
  }

  /**
   * Get current authenticated user's profile
   */
  async getMe(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw { statusCode: 404, message: 'User account not found.' };
    }
    return this.sanitizeUser(user);
  }

  /**
   * Update profile (medical profile, phone, emergency contacts, saved hospitals)
   */
  async updateProfile(userId, updates, ipAddress = '127.0.0.1') {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw { statusCode: 404, message: 'User account not found.' };
    }

    // Prohibit changing role or email via normal profile update
    const safeUpdates = {};
    if (updates.fullName) safeUpdates.fullName = updates.fullName.trim();
    if (updates.phone) safeUpdates.phone = updates.phone.trim();
    if (updates.avatar) safeUpdates.avatar = updates.avatar;
    if (updates.savedHospitals) safeUpdates.savedHospitals = updates.savedHospitals;

    if (updates.medicalProfile) {
      safeUpdates.medicalProfile = {
        ...user.medicalProfile,
        ...updates.medicalProfile,
      };
    }

    const updatedUser = await userRepository.update(userId, safeUpdates);

    await auditLogRepository.create({
      userId,
      userName: updatedUser.fullName,
      role: updatedUser.role,
      action: 'UPDATE_PROFILE',
      resourceType: 'USER',
      resourceId: userId,
      details: 'User updated personal / medical profile',
      ipAddress,
    });

    return this.sanitizeUser(updatedUser);
  }

  /**
   * Transparent Forgot-Password Prototype Handling with Anti-Enumeration
   */
  async forgotPassword(email, ipAddress = '127.0.0.1') {
    // Constant-time computation using dummy bcrypt compare to prevent timing enumeration
    const dummyHash = '$2a$10$wT28Z.xGln2h6qYF1g8q0uJtN6s4R2L0t5lqX6i2t7wZ3mY8k7K6y';
    await bcrypt.compare('dummyPasswordToEnsureConstantTiming', dummyHash);

    const user = await userRepository.findByEmail(email);

    await auditLogRepository.create({
      userId: user ? user.id : 'ANONYMOUS',
      userName: user ? user.fullName : email,
      role: user ? user.role : 'GUEST',
      action: 'PASSWORD_RESET_REQUESTED',
      resourceType: 'AUTH',
      resourceId: user ? user.id : 'unknown',
      details: `Password reset requested for email: ${email}`,
      ipAddress,
    });

    return {
      message: 'Password reset request recorded.',
      isPrototypeNotice: true,
      prototypeDetails:
        'External email delivery is not configured in this local development environment. For testing and demonstration, please sign in using the pre-seeded credentials or 1-Click Persona switcher on the login page.',
    };
  }
}

const authService = new AuthService();
module.exports = authService;
