class BaseRepository {
  constructor(database, tableName) {
    this.database = database;
    this.tableName = tableName;
  }

  async query(sql, params = {}) {
    try {
      const request = this.database.request();
      
      // Add parameters to request
      Object.keys(params).forEach(key => {
        request.input(key, params[key]);
      });
      
      const result = await request.query(sql);
      return result;
    } catch (error) {
      throw new Error(`Database query error: ${error.message}`);
    }
  }
}

module.exports = BaseRepository;