class Money {
  constructor(amount, currency = 'VND') {
    if (typeof amount !== 'number' || amount < 0) {
      throw new Error('Amount must be a non-negative number');
    }
    
    if (!this.isValidCurrency(currency)) {
      throw new Error('Invalid currency');
    }

    this._amount = Math.round(amount * 100) / 100; // Round to 2 decimal places
    this._currency = currency;
  }

  get amount() {
    return this._amount;
  }

  get currency() {
    return this._currency;
  }

  isValidCurrency(currency) {
    const validCurrencies = ['VND', 'USD', 'EUR'];
    return validCurrencies.includes(currency);
  }

  add(other) {
    if (this._currency !== other.currency) {
      throw new Error('Cannot add money with different currencies');
    }
    return new Money(this._amount + other.amount, this._currency);
  }

  subtract(other) {
    if (this._currency !== other.currency) {
      throw new Error('Cannot subtract money with different currencies');
    }
    if (this._amount < other.amount) {
      throw new Error('Insufficient funds');
    }
    return new Money(this._amount - other.amount, this._currency);
  }

  multiply(factor) {
    if (factor < 0) {
      throw new Error('Multiplication factor cannot be negative');
    }
    return new Money(this._amount * factor, this._currency);
  }

  divide(divisor) {
    if (divisor <= 0) {
      throw new Error('Division divisor must be positive');
    }
    return new Money(this._amount / divisor, this._currency);
  }

  equals(other) {
    return other instanceof Money && 
           this._amount === other.amount && 
           this._currency === other.currency;
  }

  greaterThan(other) {
    if (this._currency !== other.currency) {
      throw new Error('Cannot compare money with different currencies');
    }
    return this._amount > other.amount;
  }

  format() {
    const formatter = new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: this._currency
    });
    return formatter.format(this._amount);
  }

  toString() {
    return this.format();
  }

  toJSON() {
    return {
      amount: this._amount,
      currency: this._currency,
      formatted: this.format()
    };
  }
}

module.exports = Money;