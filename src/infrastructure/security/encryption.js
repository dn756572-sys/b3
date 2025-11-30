const crypto = require('crypto');
const logger = require('../../shared/utils/logger');

class EncryptionService {
  constructor() {
    this.algorithm = 'aes-256-gcm';
    this.key = Buffer.from(process.env.ENCRYPTION_KEY || 'default-encryption-key-32-bytes-long!', 'utf8');
    
    if (this.key.length !== 32) {
      throw new Error('Encryption key must be 32 bytes long');
    }
  }

  encrypt(text) {
    try {
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipher(this.algorithm, this.key);
      
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag();
      
      return {
        iv: iv.toString('hex'),
        data: encrypted,
        authTag: authTag.toString('hex')
      };

    } catch (error) {
      logger.error('Encryption failed:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  decrypt(encryptedData) {
    try {
      const { iv, data, authTag } = encryptedData;
      
      const decipher = crypto.createDecipher(this.algorithm, this.key);
      decipher.setAuthTag(Buffer.from(authTag, 'hex'));
      
      let decrypted = decipher.update(data, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;

    } catch (error) {
      logger.error('Decryption failed:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  encryptSensitiveData(data) {
    if (typeof data !== 'object') {
      throw new Error('Data must be an object');
    }

    const encryptedData = {};
    
    for (const [key, value] of Object.entries(data)) {
      if (this.isSensitiveField(key)) {
        encryptedData[key] = this.encrypt(String(value));
      } else {
        encryptedData[key] = value;
      }
    }

    return encryptedData;
  }

  decryptSensitiveData(encryptedData) {
    if (typeof encryptedData !== 'object') {
      throw new Error('Encrypted data must be an object');
    }

    const decryptedData = {};
    
    for (const [key, value] of Object.entries(encryptedData)) {
      if (this.isSensitiveField(key) && typeof value === 'object' && value.iv && value.data) {
        decryptedData[key] = this.decrypt(value);
      } else {
        decryptedData[key] = value;
      }
    }

    return decryptedData;
  }

  isSensitiveField(fieldName) {
    const sensitiveFields = [
      'cardNumber', 'cvv', 'expiryMonth', 'expiryYear', 
      'password', 'token', 'secret', 'key', 'pin'
    ];
    
    return sensitiveFields.some(sensitive => 
      fieldName.toLowerCase().includes(sensitive.toLowerCase())
    );
  }

  hashData(data, salt = null) {
    try {
      const useSalt = salt || crypto.randomBytes(16).toString('hex');
      const hash = crypto
        .createHmac('sha256', useSalt)
        .update(data)
        .digest('hex');
      
      return {
        hash,
        salt: useSalt
      };

    } catch (error) {
      logger.error('Hashing failed:', error);
      throw new Error('Failed to hash data');
    }
  }

  verifyHash(data, hash, salt) {
    try {
      const newHash = crypto
        .createHmac('sha256', salt)
        .update(data)
        .digest('hex');
      
      return newHash === hash;

    } catch (error) {
      logger.error('Hash verification failed:', error);
      return false;
    }
  }

  generateToken(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  maskSensitiveData(data) {
    if (typeof data !== 'object') {
      return data;
    }

    const maskedData = { ...data };
    
    for (const [key, value] of Object.entries(maskedData)) {
      if (this.isSensitiveField(key) && typeof value === 'string') {
        if (key.toLowerCase().includes('card')) {
          maskedData[key] = this.maskCardNumber(value);
        } else if (key.toLowerCase().includes('cvv')) {
          maskedData[key] = '***';
        } else if (key.toLowerCase().includes('email')) {
          maskedData[key] = this.maskEmail(value);
        } else if (key.toLowerCase().includes('phone')) {
          maskedData[key] = this.maskPhoneNumber(value);
        } else {
          maskedData[key] = this.maskString(value);
        }
      }
    }

    return maskedData;
  }

  maskCardNumber(cardNumber) {
    const cleaned = cardNumber.replace(/\s+/g, '');
    if (cleaned.length < 8) return cardNumber;
    
    const firstFour = cleaned.substring(0, 4);
    const lastFour = cleaned.substring(cleaned.length - 4);
    const masked = '*'.repeat(cleaned.length - 8);
    
    return `${firstFour}${masked}${lastFour}`;
  }

  maskEmail(email) {
    const [localPart, domain] = email.split('@');
    if (localPart.length <= 2) return email;
    
    const firstChar = localPart[0];
    const lastChar = localPart[localPart.length - 1];
    const masked = '*'.repeat(localPart.length - 2);
    
    return `${firstChar}${masked}${lastChar}@${domain}`;
  }

  maskPhoneNumber(phone) {
    if (phone.length <= 4) return phone;
    
    const lastFour = phone.substring(phone.length - 4);
    const masked = '*'.repeat(phone.length - 4);
    
    return `${masked}${lastFour}`;
  }

  maskString(str) {
    if (str.length <= 4) return '*'.repeat(str.length);
    
    const firstTwo = str.substring(0, 2);
    const lastTwo = str.substring(str.length - 2);
    const masked = '*'.repeat(str.length - 4);
    
    return `${firstTwo}${masked}${lastTwo}`;
  }
}

// Create singleton instance
const encryptionService = new EncryptionService();

module.exports = encryptionService;