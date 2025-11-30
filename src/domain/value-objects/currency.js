class Currency {
  constructor(code, symbol = null) {
    this.code = code.toUpperCase();
    this.symbol = symbol;
    this.validate();
  }

  validate() {
    const supportedCurrencies = {
      'VND': { symbol: '₫', name: 'Vietnamese Dong', decimalPlaces: 0 },
      'USD': { symbol: '$', name: 'US Dollar', decimalPlaces: 2 },
      'EUR': { symbol: '€', name: 'Euro', decimalPlaces: 2 },
      'GBP': { symbol: '£', name: 'British Pound', decimalPlaces: 2 }
    };

    if (!supportedCurrencies[this.code]) {
      throw new Error(`Unsupported currency: ${this.code}`);
    }

    const currencyInfo = supportedCurrencies[this.code];
    this.symbol = this.symbol || currencyInfo.symbol;
    this.name = currencyInfo.name;
    this.decimalPlaces = currencyInfo.decimalPlaces;
  }

  format(amount) {
    const formattedAmount = this.toDecimal(amount).toFixed(this.decimalPlaces);
    
    if (this.symbol) {
      return this.code === 'VND' ? 
        `${formattedAmount} ${this.symbol}` : 
        `${this.symbol}${formattedAmount}`;
    }
    
    return `${formattedAmount} ${this.code}`;
  }

  toDecimal(amount) {
    // Convert amount to decimal based on currency
    if (this.decimalPlaces === 0) {
      return Math.round(amount);
    }
    return parseFloat(amount);
  }

  fromDecimal(decimalAmount) {
    // Convert decimal to smallest currency unit
    if (this.decimalPlaces === 0) {
      return Math.round(decimalAmount);
    }
    return Math.round(decimalAmount * Math.pow(10, this.decimalPlaces));
  }

  convert(amount, fromCurrency, rate) {
    if (!(fromCurrency instanceof Currency)) {
      throw new Error('fromCurrency must be an instance of Currency');
    }

    const decimalAmount = fromCurrency.toDecimal(amount);
    const convertedDecimal = decimalAmount * rate;
    
    return this.fromDecimal(convertedDecimal);
  }

  getCode() {
    return this.code;
  }

  getSymbol() {
    return this.symbol;
  }

  getName() {
    return this.name;
  }

  getDecimalPlaces() {
    return this.decimalPlaces;
  }

  equals(other) {
    if (!(other instanceof Currency)) {
      return false;
    }
    return this.code === other.code;
  }

  // Static methods for common currencies
  static VND() {
    return new Currency('VND');
  }

  static USD() {
    return new Currency('USD');
  }

  static EUR() {
    return new Currency('EUR');
  }

  static GBP() {
    return new Currency('GBP');
  }
}

module.exports = Currency;