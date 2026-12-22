/**
 * Role-Based Authorization Middleware
 * Enforces role access control across patient, doctor, and admin portals.
 *
 * Supported Roles:
 * - 'patient': General hospital patients / voluntary blood donors
 * - 'doctor': Verified attending physicians / hematologists
 * - 'admin': Hospital blood bank / system administrators
 */

export const SUPPORTED_ROLES = Object.freeze(['patient', 'doctor', 'admin']);

/**
 * Reusable middleware factory to restrict endpoint access by role.
 *
 * @param  {...(string|string[])} roles - Allowed roles (e.g. 'doctor', 'admin' or ['doctor', 'admin'])
 * @returns {Function} Express middleware function (req, res, next)
 */
export const requireRole = (...roles) => {
  const allowedRoles = roles.flat().filter(Boolean);

  // Validate allowed roles configuration at declaration time
  for (const role of allowedRoles) {
    if (!SUPPORTED_ROLES.includes(role)) {
      throw new Error(
        `[Role Configuration Error] Unsupported role '${role}' configured in requireRole. Valid roles: ${SUPPORTED_ROLES.join(', ')}`
      );
    }
  }

  return (req, res, next) => {
    // 1. Authentication check: req.user must be attached by upstream auth verification
    if (!req.user || typeof req.user !== 'object') {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required. No authenticated user identity found.'
      });
    }

    // 2. Resolve effective user role (strictly from req.user, ignoring any body/query/headers)
    let effectiveRole;

    if (req.user.role !== undefined && req.user.role !== null) {
      // Explicit role provided in req.user
      if (typeof req.user.role !== 'string' || !SUPPORTED_ROLES.includes(req.user.role)) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'Access denied. Unrecognized or invalid user role.'
        });
      }
      effectiveRole = req.user.role;
    } else {
      // Legacy Patient Token Backward Compatibility:
      // Existing patient tokens sign { id } without a role field.
      // If req.user contains an id or _id but no role, it is safely treated as 'patient'.
      if (req.user.id || req.user._id) {
        effectiveRole = 'patient';
      } else {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Authentication required. Invalid user identity payload.'
        });
      }
    }

    // 3. Authorization check against allowed roles
    if (!allowedRoles.includes(effectiveRole)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Access denied. Requires one of the following roles: ${allowedRoles.join(', ')}.`
      });
    }

    // Persist verified effective role onto req.user for downstream route controllers
    req.user.role = effectiveRole;
    next();
  };
};

export default requireRole;
