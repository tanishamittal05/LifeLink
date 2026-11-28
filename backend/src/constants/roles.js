/**
 * LifeLink - User Roles & Authorization Constants
 * Defines the 5 platform roles and permission hierarchy.
 */

const ROLES = Object.freeze({
  USER: 'USER',
  HOSPITAL_ADMIN: 'HOSPITAL_ADMIN',
  DOCTOR: 'DOCTOR',
  AMBULANCE_OPERATOR: 'AMBULANCE_OPERATOR',
  SUPER_ADMIN: 'SUPER_ADMIN',
});

const ALL_ROLES = Object.values(ROLES);

const PRIVILEGED_ROLES = [
  ROLES.HOSPITAL_ADMIN,
  ROLES.DOCTOR,
  ROLES.AMBULANCE_OPERATOR,
  ROLES.SUPER_ADMIN,
];

module.exports = {
  ROLES,
  ALL_ROLES,
  PRIVILEGED_ROLES,
};
