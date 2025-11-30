class PaymentMethod {
  constructor(type, details = {}) {
    this.type = type;
    this.details = details;
    this.validate();
  }

  validate() {
    const validTypes = ['CREDIT_CARD', 'DEBIT_CARD', 'PAYPAL', 'MOMO', 'CASH'];
    
    if (!validTypes.includes(this.type)) {
      throw new Error(`Invalid payment method type: ${this.type}`);
    }

    // Validate based on payment method type
    switch (this.type) {
      case 'CREDIT_CARD':
      case 'DEBIT_CARD':
        this.validateCardDetails();
        break;
      case 'PAYPAL':
        this.validatePayPalDetails();
        break;
      case 'MOMO':
        this.validateMoMoDetails();
        break;
      case 'CASH':
        // No additional validation needed for cash
        break;
      default:
        throw new Error(`Unsupported payment method type: ${this.type}`);
    }
  }

  validateCardDetails() {
    const { cardNumber, expiryMonth, expiryYear, cvv, cardHolder } = this.details;
    
    if (!cardNumber || !this.isValidCardNumber(cardNumber)) {
      throw new Error('Invalid card number');
    }
    
    if (!expiryMonth || !expiryYear || !this.isValidExpiryDate(expiryMonth, expiryYear)) {
      throw new Error('Invalid expiry date');
    }
    
    if (!cvv || !this.isValidCVV(cvv)) {
      throw new Error('Invalid CVV');
    }
    
    if (!cardHolder) {
      throw new Error('Card holder name is required');
    }
  }

  validatePayPalDetails() {
    const { email } = this.details;
    
    if (!email || !this.isValidEmail(email)) {
      throw new Error('Valid PayPal email is required');
    }
  }

  validateMoMoDetails() {
    const { phoneNumber } = this.details;
    
    if (!phoneNumber || !this.isValidPhoneNumber(phoneNumber)) {
      throw new Error('Valid MoMo phone number is required');
    }
  }

  isValidCardNumber(cardNumber) {
    // Simple Luhn algorithm check
    const cleaned = cardNumber.replace(/\s+/g, '');
    if (!/^\d+$/.test(cleaned)) return false;
    
    let sum = 0;
    let isEven = false;
    
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned.charAt(i), 10);
      
      if (isEven) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }
      
      sum += digit;
      isEven = !isEven;
    }
    
    return sum % 10 === 0;
  }

  isValidExpiryDate(month, year) {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;
    
    const expiryYear = parseInt(year, 10);
    const expiryMonth = parseInt(month, 10);
    
    if (expiryYear < currentYear) return false;
    if (expiryYear === currentYear && expiryMonth < currentMonth) return false;
    if (expiryMonth < 1 || expiryMonth > 12) return false;
    
    return true;
  }

  isValidCVV(cvv) {
    return /^\d{3,4}$/.test(cvv);
  }

  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  isValidPhoneNumber(phone) {
    // Basic phone number validation
    return /^\+?[\d\s-()]{10,}$/.test(phone);
  }

  getMaskedDetails() {
    switch (this.type) {
      case 'CREDIT_CARD':
      case 'DEBIT_CARD':
        return {
          type: this.type,
          maskedCardNumber: `****${this.details.cardNumber.slice(-4)}`,
          expiryMonth: this.details.expiryMonth,
          expiryYear: this.details.expiryYear,
          cardHolder: this.details.cardHolder
        };
      case 'PAYPAL':
        return {
          type: this.type,
          email: this.details.email
        };
      case 'MOMO':
        return {
          type: this.type,
          phoneNumber: this.details.phoneNumber
        };
      case 'CASH':
        return {
          type: this.type
        };
      default:
        return { type: this.type };
    }
  }

  getType() {
    return this.type;
  }

  getDetails() {
    return { ...this.details };
  }

  equals(other) {
    return this.type === other.type && 
           JSON.stringify(this.details) === JSON.stringify(other.details);
  }
}

module.exports = PaymentMethod;