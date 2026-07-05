'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ShoppingBag, Star, Shield, HelpCircle, ArrowLeft, MousePointerClick } from 'lucide-react';
import styles from './demo.module.css';

export default function DemoPage() {
  // Inject widget script on mount
  useEffect(() => {
    // Check if script already exists to prevent duplicate injection
    const existingScript = document.querySelector('script[src*="/api/widget/script.js"]');
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = '/api/widget/script.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const mockProducts = [
    {
      name: 'AeroGlide Pro Wireless Mouse',
      price: '$89.99',
      rating: '4.8',
      desc: 'High-precision wireless gaming mouse with 80hr battery.',
      orderId: 'ORD-10492',
      customer: 'customer1@example.com',
      image: '/mouse.png',
    },
    {
      name: 'Apex Type-C Mechanical Keyboard',
      price: '$189.50',
      rating: '4.9',
      desc: 'Ergonomic hot-swappable keyboard with tactile linear switches.',
      orderId: 'ORD-20981',
      customer: 'customer2@example.com',
      image: '/keyboard.png',
    },
    {
      name: 'Horizon 34" Curved UltraWide Monitor',
      price: '$749.99',
      rating: '4.7',
      desc: '34-inch curved monitor with 144Hz refresh rate and HDR.',
      orderId: 'ORD-30512',
      customer: 'customer3@example.com',
      image: '/monitor.png',
    },
    {
      name: 'Titan ANC Wireless Headphones',
      price: '$299.00',
      rating: '4.8',
      desc: 'Premium active noise cancelling headphones with spatial audio.',
      orderId: 'ORD-40122',
      customer: 'alex.rivera@gmail.com',
      image: '/headphones.png',
    }
  ];

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <div className={`${styles.headerContent} container`}>
          <div className={styles.logo}>
            <ShoppingBag className="text-indigo-500" />
            <span>AeroTech Store</span>
          </div>
          <nav className={styles.nav}>
            <a href="#">Products</a>
            <a href="#">Support</a>
            <a href="/login" style={{ color: 'var(--primary)', fontWeight: '600' }}>Agent Dashboard</a>
          </nav>
        </div>
      </header>

      <main className="container">
        <div className={styles.hero}>
          <div className={styles.heroGlow} />
          
          <div style={{ marginBottom: '1.5rem', display: 'inline-flex', alignItems: 'center' }}>
            <Link href="/" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', gap: '4px' }}>
              <ArrowLeft size={12} /> Back to Landing Page
            </Link>
          </div>

          <h1 className={styles.heroTitle}>Premium Gear for Innovators</h1>
          <p className={styles.heroSubtitle}>
            Engineered to elevate your workspace and maximize focus. Standard 2-day shipping on all domestic orders.
          </p>

          <div className={styles.storefrontInfoCard}>
            <h3>💡 SupportAI Widget Testing Center</h3>
            <p>
              In the bottom-right corner of this page, you should see a floating purple support chat bubble. You can interact with it to test the platform.
            </p>
            <ul>
              <li><strong>RAG Search:</strong> Ask questions like <em>"What is your return policy?"</em> (if you've uploaded relevant documents to the Knowledge Base in the Dashboard).</li>
              <li><strong>Order Lookup (Tool Call):</strong> Ask <em>"What is the status of my order ORD-10492?"</em>. The AI agent will verify it in the database and report its delivery details. Try using other order IDs from the list below.</li>
              <li><strong>Escalation (Tool Call):</strong> Ask to <em>"speak to a human"</em> or type a complaint. The agent will open a ticket, and you can watch this chat pop up in real-time in the Agent Dashboard!</li>
            </ul>
          </div>
        </div>

        <h2 style={{ marginBottom: '2rem', fontSize: '1.5rem' }}>Featured Products & Test Orders</h2>
        
        <div className={styles.productsGrid}>
          {mockProducts.map((p, index) => (
            <div key={index} className={styles.productCard}>
              <div className={styles.productImage}>
                <img src={p.image} alt={p.name} className={styles.productPhoto} />
              </div>
              <h3 className={styles.productName}>{p.name}</h3>
              <p style={{ fontSize: '0.8rem', color: '#9ca3af', minHeight: '40px', marginBottom: '0.75rem' }}>{p.desc}</p>
              <div className={styles.productPrice}>{p.price}</div>
              
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.75rem', marginBottom: '1rem', border: '1px dashed rgba(255,255,255,0.05)' }}>
                <div style={{ color: '#9ca3af' }}>Test Order Info:</div>
                <div style={{ color: '#fff', fontWeight: '500', marginTop: '2px' }}>ID: <code style={{ color: '#818cf8' }}>{p.orderId}</code></div>
                <div style={{ color: '#9ca3af', marginTop: '2px' }}>Email: <code style={{ color: '#e2e8f0' }}>{p.customer}</code></div>
              </div>

              <button className="btn btn-secondary buyBtn" onClick={() => alert(`This is a mock shop storefront! Use the support widget in the bottom-right corner to ask about order ${p.orderId}.`)}>
                Buy Now
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
