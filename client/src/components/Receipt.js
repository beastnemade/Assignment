import React from 'react';
import './Receipt.css';

const Receipt = ({ receipt, onClose }) => {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(price);
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="receipt-overlay" onClick={onClose}>
      <div className="receipt-modal" onClick={(e) => e.stopPropagation()}>
        <div className="receipt-header">
          <div className="receipt-success-icon">✓</div>
          <h2>Order Confirmed!</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="receipt-content">
          <div className="receipt-info">
            <p><strong>Order ID:</strong> {receipt.orderId}</p>
            <p><strong>Date:</strong> {formatDate(receipt.timestamp)}</p>
            <div className="customer-info">
              <p><strong>Customer:</strong> {receipt.customer.name}</p>
              <p><strong>Email:</strong> {receipt.customer.email}</p>
            </div>
          </div>

          <div className="receipt-items">
            <h3>Order Items</h3>
            <table className="receipt-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {receipt.items.map((item, index) => (
                  <tr key={index}>
                    <td>{item.name}</td>
                    <td>{item.quantity}</td>
                    <td>{formatPrice(item.price)}</td>
                    <td>{formatPrice(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="receipt-total">
            <div className="total-row">
              <span>Total Amount:</span>
              <strong>{formatPrice(receipt.total)}</strong>
            </div>
          </div>

          <div className="receipt-footer">
            <p className="thank-you">Thank you for your purchase!</p>
            <button className="close-receipt-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Receipt;

