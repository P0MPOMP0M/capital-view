import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { Line } from 'react-chartjs-2';
import './App.css';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const API_KEY = 'pk_c0e67d98ecfe47ff984eb5c373d16fea';

function App() {
    const [stocks, setStocks] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [currency, setCurrency] = useState('USD');
    const [totalValue, setTotalValue] = useState(0);
    const [showSearch, setShowSearch] = useState(false);

    useEffect(() => {
        const interval = setInterval(() => {
            updateStockPrices();
        }, 1000);
        return () => clearInterval(interval);
    }, [stocks]);

    useEffect(() => {
        const total = stocks.reduce((sum, stock) => sum + (stock.shares * stock.price), 0);
        setTotalValue(total);
    }, [stocks]);

    const updateStockPrices = async () => {
        const updated = await Promise.all(
            stocks.map(async (stock) => {
                try {
                    const response = await axios.get(`https://cloud.iexapis.com/stable/data/CORE/QUOTE/${stock.symbol}?token=${API_KEY}`);
                    return { ...stock, price: response.data.latestPrice, change: response.data.change, changePercent: response.data.changePercent, };
                } catch (error) {
                    return stock;
                }
            })
        );
        setStocks(updated);
    };

    const searchStocks = async (query) => {
        setSearchTerm(query);
        if (query.length < 1) {
            setSearchResults([]);
            return;
        }
        try {
            const response = await axios.get(`https://cloud.iexapis.com/stable/search/${query}?token=${API_KEY}`);
            setSearchResults(response.data);
        } catch (error) {
            console.error('Search error:', error);
        }
    };

    const addStock = (symbol, companyName) => {
        const shares = prompt(`How many shares of ${symbol}?`);
        const purchasePrice = prompt(`Purchase price per share?`);
        if (shares && purchasePrice) {
            setStocks([...stocks, { id: Date.now(), symbol: symbol.toUpperCase(), name: companyName, shares: parseFloat(shares), purchasePrice: parseFloat(purchasePrice), price: 0, change: 0, changePercent: 0, }]);
            setSearchTerm('');
            setSearchResults([]);
            setShowSearch(false);
        }
    };

    const removeStock = (id) => {
        setStocks(stocks.filter(stock => stock.id !== id));
    };

    const chartData = {
        labels: stocks.map(s => s.symbol),
        datasets: [{
            label: 'Price',
            data: stocks.map(s => s.price),
            borderColor: '#667eea',
            backgroundColor: 'rgba(102, 126, 234, 0.1)',
            tension: 0.4,
            fill: true,
        }],
    };

    return (
        <div className='app'>
            <header className='header'>
                <h1>💎 Capital View</h1>
                <div className='header-controls'>
                    <select value={currency} onChange={(e) => setCurrency(e.target.value)} className='currency-select'>
                        <option value='USD'>USD 🇺🇸</option>
                        <option value='EUR'>EUR 🇪🇺</option>
                        <option value='GBP'>GBP 🇬🇧</option>
                        <option value='JPY'>JPY 🇯🇵</option>
                    </select>
                    <button onClick={() => setShowSearch(!showSearch)} className='search-btn'>🔍 Add Stock</button>
                </div>
            </header>
            {showSearch && (
                <div className='search-container'>
                    <input type='text' placeholder='Search stocks (AAPL, GOOGL, TSLA)...' value={searchTerm} onChange={(e) => searchStocks(e.target.value)} className='search-input' autoFocus />
                    <div className='search-results'>
                        {searchResults.map((result) => (
                            <div key={result.symbol} className='search-result-item' onClick={() => addStock(result.symbol, result.companyName)}>
                                <span className='symbol'>{result.symbol}</span>
                                <span className='company'>{result.companyName}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            <div className='portfolio-summary'>
                <div className='summary-card'>
                    <h2>Total Portfolio Value</h2>
                    <p className='total-value'>${totalValue.toFixed(2)}</p>
                    <p className='summary-subtitle'>in {currency}</p>
                </div>
            </div>
            {stocks.length > 0 && (
                <div className='chart-container'>
                    <h3>Portfolio Overview</h3>
                    <Line data={chartData} options={{ responsive: true, plugins: { legend: { position: 'top' } } }} />
                </div>
            )}
            <div className='stocks-container'>
                <h2>Your Holdings</h2>
                {stocks.length === 0 ? (
                    <p className='empty-message'>No stocks yet. Click Add Stock to get started!</p>
                ) : (
                    <div className='stocks-grid'>
                        {stocks.map((stock) => (
                            <div key={stock.id} className={`stock-card ${stock.change >= 0 ? 'positive' : 'negative'}`}> 
                                <div className='stock-header'>
                                    <h3>{stock.symbol}</h3>
                                    <button onClick={() => removeStock(stock.id)} className='delete-btn'>✕</button>
                                </div>
                                <p className='company-name'>{stock.name}</p>
                                <div className='stock-info'>
                                    <div className='info-item'>
                                        <span className='label'>Shares:</span>
                                        <span className='value'>{stock.shares}</span>
                                    </div>
                                    <div className='info-item'>
                                        <span className='label'>Current Price:</span>
                                        <span className='value'>${stock.price.toFixed(2)}</span>
                                    </div>
                                    <div className='info-item'>
                                        <span className='label'>Purchase Price:</span>
                                        <span className='value'>${stock.purchasePrice.toFixed(2)}</span>
                                    </div>
                                    <div className='info-item'>
                                        <span className='label'>Total Value:</span>
                                        <span className='value'>${(stock.shares * stock.price).toFixed(2)}</span>
                                    </div>
                                    <div className='info-item'>
                                        <span className='label'>Change:</span>
                                        <span className={`value ${stock.change >= 0 ? 'green' : 'red'}`}> ${stock.change.toFixed(2)} ({stock.changePercent.toFixed(2)}%) </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default App;