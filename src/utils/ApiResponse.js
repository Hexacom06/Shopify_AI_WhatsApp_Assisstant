// src/utils/ApiResponse.js
export class ApiResponse {
  constructor(statusCode, data = null, message = 'Success', errors = null) {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
    this.errors = errors;
    this.timestamp = new Date().toISOString();
  }
}
export default ApiResponse;
