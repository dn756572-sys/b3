const jwt = require('jsonwebtoken');
const axios = require('axios');

class AuthMiddleware {
  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'your-default-jwt-secret-for-development';
    this.userServiceUrl = process.env.USER_SERVICE_URL || 'http://localhost:3002';
  }

  async authenticate(req, res, next) {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          message: 'Authentication token required',
          code: 'AUTH_TOKEN_REQUIRED'
        });
      }

      const token = authHeader.substring(7);
      
      if (process.env.NODE_ENV === 'production') {
        // Production: Verify với User Service
        try {
          const response = await axios.get(`${this.userServiceUrl}/api/auth/verify`, {
            headers: { 
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            timeout: 5000
          });

          if (response.data.success && response.data.user) {
            req.user = response.data.user;
            req.token = token;
            return next();
          }
        } catch (serviceError) {
          console.warn('User service authentication failed, falling back to JWT verification:', serviceError.message);
        }
      }

      // Fallback: Verify JWT locally
      try {
        const decoded = jwt.verify(token, this.jwtSecret);
        req.user = {
          id: decoded.userId || decoded.id,
          email: decoded.email,
          role: decoded.role || 'customer',
          name: decoded.name
        };
        req.token = token;
        return next();
      } catch (jwtError) {
        // Development fallback với mock user
        if (process.env.NODE_ENV === 'development') {
          console.warn('JWT verification failed, using development mock user');
          req.user = { 
            id: req.headers['user-id'] || '22222222-2222-2222-2222-222222222222',
            email: req.headers['user-email'] || 'customer1@gmail.com',
            role: req.headers['user-role'] || 'customer',
            name: req.headers['user-name'] || 'John Doe'
          };
          return next();
        }
        
        throw new Error('Invalid authentication token');
      }

    } catch (error) {
      console.error('Authentication error:', error);
      
      return res.status(401).json({
        success: false,
        message: 'Authentication failed',
        code: 'AUTH_FAILED',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  requireRole(requiredRole) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
          code: 'AUTH_REQUIRED'
        });
      }

      const userRole = req.user.role;
      const rolesHierarchy = {
        'customer': 1,
        'manager': 2,
        'admin': 3
      };

      const userLevel = rolesHierarchy[userRole] || 0;
      const requiredLevel = rolesHierarchy[requiredRole] || 0;

      if (userLevel < requiredLevel) {
        return res.status(403).json({
          success: false,
          message: `Insufficient permissions. Required role: ${requiredRole}`,
          code: 'INSUFFICIENT_PERMISSIONS',
          userRole,
          requiredRole
        });
      }

      next();
    };
  }

  requireAnyRole(requiredRoles) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
          code: 'AUTH_REQUIRED'
        });
      }

      if (!Array.isArray(requiredRoles)) {
        requiredRoles = [requiredRoles];
      }

      if (!requiredRoles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: `Insufficient permissions. Required one of: ${requiredRoles.join(', ')}`,
          code: 'INSUFFICIENT_PERMISSIONS',
          userRole: req.user.role,
          requiredRoles
        });
      }

      next();
    };
  }

  // Optional authentication - sets user if available but doesn't require it
  optionalAuthenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    
    // Try to verify but don't fail if invalid
    try {
      const decoded = jwt.verify(token, this.jwtSecret);
      req.user = {
        id: decoded.userId || decoded.id,
        email: decoded.email,
        role: decoded.role || 'customer',
        name: decoded.name
      };
      req.token = token;
    } catch (error) {
      // Silently fail for optional auth
      console.warn('Optional authentication failed:', error.message);
    }
    
    next();
  }

  // Extract user from token without verification (for internal use)
  extractUserFromToken(token) {
    try {
      if (!token) return null;
      
      const decoded = jwt.decode(token);
      if (!decoded) return null;
      
      return {
        id: decoded.userId || decoded.id,
        email: decoded.email,
        role: decoded.role || 'customer',
        name: decoded.name
      };
    } catch (error) {
      return null;
    }
  }
}

module.exports = AuthMiddleware;