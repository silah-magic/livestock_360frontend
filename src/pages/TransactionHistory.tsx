import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../app/store';
import { fetchTransactions } from '../features/marketplace/marketplaceSlice';
import { Link } from 'react-router-dom';
const TransactionHistory: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { transactions, loading } = useSelector((state: RootState) => state.marketplace);

  useEffect(() => {
    dispatch(fetchTransactions());
  }, [dispatch]);

  if (loading) return <div>Loading transactions...</div>;

  return (
    <div>
      <h2>Transaction History</h2>
      <ul>
        {transactions.map(tx => (
          <li key={tx.id}>
            Amount: KES {tx.amount} on {tx.transaction_date} - {tx.is_completed ? 'Completed' : 'Pending'}
            {tx.listing && <span> (Listing ID: {tx.listing})</span>}
          </li>
        ))}
      </ul>
      <Link to="/">Back</Link>
    </div>
  );
};

export default TransactionHistory;