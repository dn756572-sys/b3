class PaymentMethodDTO {
  constructor(paymentMethod) {
    this.type = paymentMethod.type;
    this.details = paymentMethod.details;
  }

  toResponse() {
    const maskedDetails = this.getMaskedDetails();
    return {
      type: this.type,
      ...maskedDetails
    };
  }

  getMaskedDetails() {
    switch (this.type) {
      case 'CREDIT_CARD':
      case 'DEBIT_CARD':
        return {
          maskedCardNumber: `****${this.details.cardNumber.slice(-4)}`,
          expiryMonth: this.details.expiryMonth,
          expiryYear: this.details.expiryYear,
          cardHolder: this.details.cardHolder
        };
      case 'PAYPAL':
        return {
          email: this.details.email
        };
      case 'MOMO':
        return {
          phoneNumber: this.details.phoneNumber
        };
      case 'CASH':
        return {};
      default:
        return {};
    }
  }

  validate() {
    const errors = [];

    if (!this.type) {
      errors.push('Payment method type is required');
    }

    const validTypes = ['CREDIT_CARD', 'DEBIT_CARD', 'PAYPAL', 'MOMO', 'CASH'];
    if (!validTypes.includes(this.type)) {
      errors.push(`Invalid payment method type. Must be one of: ${validTypes.join(', ')}`);
    }

    // Type-specific validation
    switch (this.type) {
      case 'CREDIT_CARD':
      case 'DEBIT_CARD':
        if (!this.details.cardNumber) errors.push('Card number is required');
        if (!this.details.expiryMonth) errors.push('Expiry month is required');
        if (!this.details.expiryYear) errors.push('Expiry year is required');
        if (!this.details.cvv) errors.push('CVV is required');
        if (!this.details.cardHolder) errors.push('Card holder name is required');
        break;
      case 'PAYPAL':
        if (!this.details.email) errors.push('PayPal email is required');
        break;
      case 'MOMO':
        if (!this.details.phoneNumber) errors.push('MoMo phone number is required');
        break;
    }

    if (errors.length > 0) {
      throw new Error(`Payment method validation failed: ${errors.join(', ')}`);
    }

    return true;
  }

  toValueObject() {
    const PaymentMethod = require('../../domain/value-objects/payment-method');
    return new PaymentMethod(this.type, this.details);
  }
}

class PaymentMethodResponseDTO {
  static fromValueObject(paymentMethod) {
    const dto = new PaymentMethodDTO({
      type: paymentMethod.getType(),
      details: paymentMethod.getDetails()
    });
    return dto.toResponse();
  }

  static fromList(paymentMethods) {
    return paymentMethods.map(pm => this.fromValueObject(pm));
  }
}

class CreatePaymentMethodDTO {
  constructor(data) {
    this.type = data.type;
    this.details = data.details || {};
  }

  validate() {
    const dto = new PaymentMethodDTO(this);
    return dto.validate();
  }

  toValueObject() {
    const PaymentMethod = require('../../domain/value-objects/payment-method');
    return new PaymentMethod(this.type, this.details);
  }
}

module.exports = {
  PaymentMethodDTO,
  PaymentMethodResponseDTO,
  CreatePaymentMethodDTO
};