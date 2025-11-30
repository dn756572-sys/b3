class GetOrderHistoryQuery {
  constructor({ 
    userId, 
    page = 1, 
    limit = 10, 
    status, 
    startDate, 
    endDate,
    sortBy = 'createdAt',
    sortOrder = 'DESC'
  }) {
    this.userId = userId;
    this.page = Math.max(1, page);
    this.limit = Math.min(Math.max(1, limit), 100);
    this.status = status;
    this.startDate = startDate ? new Date(startDate) : null;
    this.endDate = endDate ? new Date(endDate) : null;
    this.sortBy = sortBy;
    this.sortOrder = sortOrder.toUpperCase();
    
    this.validate();
  }

  validate() {
    if (!this.userId) {
      throw new Error('User ID is required');
    }

    const validSortFields = ['createdAt', 'updatedAt', 'totalAmount', 'status'];
    if (!validSortFields.includes(this.sortBy)) {
      throw new Error(`Invalid sort field. Must be one of: ${validSortFields.join(', ')}`);
    }

    if (this.sortOrder !== 'ASC' && this.sortOrder !== 'DESC') {
      throw new Error('Sort order must be ASC or DESC');
    }

    if (this.startDate && this.endDate && this.startDate > this.endDate) {
      throw new Error('Start date cannot be after end date');
    }
  }

  getOffset() {
    return (this.page - 1) * this.limit;
  }
}

class GetOrderHistoryQueryHandler {
  constructor(orderRepository) {
    this.orderRepository = orderRepository;
  }

  async execute(query) {
    const filters = {
      userId: query.userId,
      status: query.status,
      startDate: query.startDate,
      endDate: query.endDate
    };

    const [orders, totalCount] = await Promise.all([
      this.orderRepository.findByFilters(filters, {
        limit: query.limit,
        offset: query.getOffset(),
        sortBy: query.sortBy,
        sortOrder: query.sortOrder
      }),
      this.orderRepository.countByFilters(filters)
    ]);

    const totalPages = Math.ceil(totalCount / query.limit);

    return {
      orders: orders.map(order => order.toJSON()),
      pagination: {
        page: query.page,
        limit: query.limit,
        totalCount,
        totalPages,
        hasNext: query.page < totalPages,
        hasPrev: query.page > 1
      }
    };
  }
}

module.exports = { GetOrderHistoryQuery, GetOrderHistoryQueryHandler };