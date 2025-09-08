import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [userName, setUserName] = useState('');
  const [crushName, setCrushName] = useState('');
  const [lovePercentage, setLovePercentage] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState([]);
  const [shake, setShake] = useState(false);
  const [currentQuote, setCurrentQuote] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);
  const [burstHearts, setBurstHearts] = useState([]);
  const [currentInterval, setCurrentInterval] = useState(null);

  // Cleanup interval on component unmount or when starting new calculation
  useEffect(() => {
    return () => {
      if (currentInterval) {
        clearInterval(currentInterval);
      }
    };
  }, [currentInterval]);

  // Helper: fetch with timeout
  const fetchWithTimeout = async (url, options = {}, timeoutMs = 8000) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  // Best-effort background append with retries and exponential backoff
  const appendResultInBackground = async (name1, name2, percentage) => {
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await fetchWithTimeout('https://love-calculator-1-ha6i.onrender.com', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': `${name1}:${name2}:${percentage}`,
          },
          body: JSON.stringify({ name1, name2, percentage })
        }, 15000); // longer timeout in background

        if (response && response.ok) {
          return true; // appended
        }
      } catch (_) {
        // ignore and retry
      }
      // exponential backoff: 800ms, 1600ms, 3200ms
      const backoffMs = 800 * Math.pow(2, attempt - 1);
      await new Promise(res => setTimeout(res, backoffMs));
    }
    return false;
  };

  const funnyQuotes = [
    { range: [0, 20], quotes: [
      "Ouch! That's colder than my ex's heart! ❄️",
      "Friend zone level: Maximum! 😅",
      "Maybe try turning it off and on again? 🔌",
      "Error 404: Love not found! 💔",
      "You have better chemistry with your WiFi! 📶"
    ]},
    { range: [21, 40], quotes: [
      "There's hope... somewhere... maybe? 🤔",
      "Netflix and chill... separately! 📺",
      "You're in the 'maybe if I was the last person on earth' zone! 🌍",
      "Your love is loading... please wait 10-15 years! ⏳",
      "Friendzone with occasional eye contact! 👀"
    ]},
    { range: [41, 60], quotes: [
      "50/50 chance - like flipping a coin, but with feelings! 🪙",
      "You're in the 'I like you but...' territory! 😬",
      "Decent chemistry, terrible timing! ⏰",
      "Your crush is thinking about it... while scrolling Instagram! 📱",
      "Situationship potential detected! 💫"
    ]},
    { range: [61, 80], quotes: [
      "Now we're talking! Sparks are flying! ✨",
      "Your crush definitely saved your number! 📞",
      "Wedding bells in the distance? 🔔",
      "They actually laugh at your jokes! 😄",
      "Congrats! You're not in the friend zone! 🎉"
    ]},
    { range: [81, 100], quotes: [
      "SOMEONE CALL 911! THIS LOVE IS ON FIRE! 🔥",
      "Soulmate alert! Universe is shook! 🌟",
      "Even your horoscope is jealous! ♈",
      "Disney called, they want their love story back! 👑",
      "Your kids will be beautiful! 👶"
    ]}
  ];

  const getRandomQuote = (percentage) => {
    const category = funnyQuotes.find(cat => 
      percentage >= cat.range[0] && percentage <= cat.range[1]
    );
    const quotes = category ? category.quotes : ["Love is mysterious! 💕"];
    return quotes[Math.floor(Math.random() * quotes.length)];
  };

  const generateFloatingHearts = () => {
    const hearts = [];
    for (let i = 0; i < 20; i++) {
      hearts.push({
        id: Math.random(),
        left: Math.random() * 100,
        animationDuration: 2 + Math.random() * 3,
        size: 20 + Math.random() * 30,
        delay: Math.random() * 2
      });
    }
    setFloatingHearts(hearts);
  };

  const generateBurstHearts = () => {
    const hearts = [];
    const heartEmojis = ['💕', '💖', '💗', '💓', '❤️', '💝', '💘', '💞'];
    for (let i = 0; i < 30; i++) {
      hearts.push({
        id: Math.random(),
        emoji: heartEmojis[Math.floor(Math.random() * heartEmojis.length)],
        left: 45 + Math.random() * 10,
        top: 40 + Math.random() * 20,
        size: 20 + Math.random() * 40,
        angle: Math.random() * 360,
        distance: 100 + Math.random() * 200
      });
    }
    setBurstHearts(hearts);
  };

  const calculateLove = async () => {
    if (!userName.trim() || !crushName.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }

    // Clear any existing interval
    if (currentInterval) {
      clearInterval(currentInterval);
      setCurrentInterval(null);
    }

    setIsCalculating(true);
    setShowResult(false);
    setShowConfetti(false);
    setLovePercentage(0); // Reset percentage to 0
    generateFloatingHearts();

    try {
      // Add timeout to prevent long API waits
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout
      
      const response = await fetch('https://love-calculator-1-ha6i.onrender.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name1: userName,
          name2: crushName
        }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      const data = await response.json();
      const targetPercentage = data.percentage || Math.floor(Math.random() * 100) + 1;
      // Fire-and-forget background append to increase reliability
      appendResultInBackground(userName, crushName, targetPercentage);
      
      // Animate counting up to the target percentage
      let counter = 0;
      const increment = targetPercentage / 10; // Divide into 10 steps for much faster animation
      const interval = setInterval(() => {
        counter += increment;
        if (counter >= targetPercentage) {
          setLovePercentage(targetPercentage);
          setCurrentQuote(getRandomQuote(targetPercentage));
          clearInterval(interval);
          setCurrentInterval(null);
          
          setTimeout(() => {
            setIsCalculating(false);
            setShowResult(true);
            if (targetPercentage >= 70) {
              setShowConfetti(true);
              generateBurstHearts();
            }
          }, 150); // Reduced to 150ms for faster completion
        } else {
          setLovePercentage(Math.min(Math.floor(counter), targetPercentage)); // Ensure it doesn't exceed target
        }
      }, 20); // Reduced to 20ms for much faster animation
      setCurrentInterval(interval);

    } catch (error) {
      console.error('Error:', error);
      // Fallback calculation if API fails - make it super fast
      const fallbackPercentage = Math.floor(Math.random() * 100) + 1;
      // Also try to append fallback result in background
      appendResultInBackground(userName, crushName, fallbackPercentage);
      
      let counter = 0;
      const increment = fallbackPercentage / 5; // Divide into only 5 steps for super fast animation
      const interval = setInterval(() => {
        counter += increment;
        if (counter >= fallbackPercentage) {
          setLovePercentage(fallbackPercentage);
          setCurrentQuote(getRandomQuote(fallbackPercentage));
          clearInterval(interval);
          setCurrentInterval(null);
          
          setTimeout(() => {
            setIsCalculating(false);
            setShowResult(true);
            if (fallbackPercentage >= 70) {
              setShowConfetti(true);
              generateBurstHearts();
            }
          }, 100); // Reduced to 100ms for super fast completion
        } else {
          setLovePercentage(Math.min(Math.floor(counter), fallbackPercentage)); // Ensure it doesn't exceed target
        }
      }, 15); // Reduced to 15ms for super fast animation
      setCurrentInterval(interval);
    }
  };

  const resetCalculator = () => {
    // Clear any running interval
    if (currentInterval) {
      clearInterval(currentInterval);
      setCurrentInterval(null);
    }
    
    setUserName('');
    setCrushName('');
    setLovePercentage(null);
    setShowResult(false);
    setFloatingHearts([]);
    setCurrentQuote('');
    setShowConfetti(false);
    setBurstHearts([]);
    setIsCalculating(false);
  };

  const getHeartColor = (percentage) => {
    if (percentage <= 20) return '#6b7280';
    if (percentage <= 40) return '#3b82f6';
    if (percentage <= 60) return '#8b5cf6';
    if (percentage <= 80) return '#ec4899';
    return '#ef4444';
  };

  const getEmojiForPercentage = (percentage) => {
    if (percentage <= 20) return '💔';
    if (percentage <= 40) return '😐';
    if (percentage <= 60) return '😊';
    if (percentage <= 80) return '😍';
    return '💕';
  };

  return (
    <div className="app">
      <div className="background-animation"></div>
      <div className="heart-pattern"></div>
      
      {floatingHearts.map(heart => (
        <div
          key={heart.id}
          className="floating-heart"
          style={{
            left: `${heart.left}%`,
            animationDuration: `${heart.animationDuration}s`,
            animationDelay: `${heart.delay}s`,
            fontSize: `${heart.size}px`
          }}
        >
          💕
        </div>
      ))}

      {showConfetti && burstHearts.map(heart => (
        <div
          key={heart.id}
          className="burst-heart"
          style={{
            left: `${heart.left}%`,
            top: `${heart.top}%`,
            fontSize: `${heart.size}px`,
            '--angle': `${heart.angle}deg`,
            '--distance': `${heart.distance}px`
          }}
        >
          {heart.emoji}
        </div>
      ))}

      {showConfetti && (
        <div className="confetti-container">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="confetti"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                backgroundColor: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', '#f0932b', '#eb4d4b', '#6ab04c'][Math.floor(Math.random() * 7)]
              }}
            />
          ))}
        </div>
      )}

      <div className="container">
        <div className="container-glow"></div>
        <header className="header">
          <h1 className="title">
            <span className="heart-icon">💘</span>
            <span className="title-text">Love Calculator</span>
            <span className="heart-icon">💘</span>
          </h1>
          <p className="subtitle">✨ Discover your love compatibility! ✨</p>
        </header>

        {!showResult ? (
          <div className={`input-section ${shake ? 'shake' : ''}`}>
            <div className="input-group">
              <label htmlFor="userName" className="fancy-label">
                <span className="label-icon">👤</span>
                Your Name
                <span className="sparkle">✨</span>
              </label>
              <input
                id="userName"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Enter your name"
                className="love-input"
                disabled={isCalculating}
              />
            </div>

            <div className="heart-separator">
              <span className="separator-heart">💝</span>
              <div className="pulse-ring"></div>
              <div className="pulse-ring"></div>
            </div>

            <div className="input-group">
              <label htmlFor="crushName" className="fancy-label">
                <span className="label-icon">💕</span>
                Your Crush's Name
                <span className="sparkle">✨</span>
              </label>
              <input
                id="crushName"
                type="text"
                value={crushName}
                onChange={(e) => setCrushName(e.target.value)}
                placeholder="Enter crush's name"
                className="love-input"
                disabled={isCalculating}
              />
            </div>

            <button 
              onClick={calculateLove}
              className={`calculate-btn ${isCalculating ? 'calculating' : ''}`}
              disabled={isCalculating}
            >
              {isCalculating ? (
                <>
                  <span className="spinner"></span>
                  Calculating Love...
                </>
              ) : (
                <>
                  <span className="btn-heart">💕</span>
                  Calculate Love
                  <span className="btn-heart">💕</span>
                </>
              )}
            </button>

            {isCalculating && lovePercentage !== null && (
              <div className="loading-percentage">
                <div className="percentage-display">
                  {lovePercentage}%
                </div>
                <div className="loading-bar">
                  <div 
                    className="loading-fill"
                    style={{ 
                      width: `${lovePercentage}%`,
                      backgroundColor: getHeartColor(lovePercentage)
                    }}
                  >
                    <span className="loading-sparkle">✨</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="result-section">
            {lovePercentage >= 70 && (
              <div className="congratulations">
                🎉 CONGRATULATIONS! 🎉
              </div>
            )}
            
            <div className="names-display">
              <span className="name">{userName}</span>
              <span className="heart-pulse">💖</span>
              <span className="name">{crushName}</span>
            </div>

            <div className="percentage-circle">
              <svg className="progress-ring" width="200" height="200">
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ec4899" />
                    <stop offset="100%" stopColor="#ef4444" />
                  </linearGradient>
                </defs>
                <circle
                  className="progress-ring-bg"
                  cx="100"
                  cy="100"
                  r="90"
                  fill="none"
                  stroke="url(#gradient)"
                  strokeWidth="10"
                  opacity="0.2"
                />
                <circle
                  className="progress-ring-fill"
                  cx="100"
                  cy="100"
                  r="90"
                  fill="none"
                  stroke={getHeartColor(lovePercentage)}
                  strokeWidth="10"
                  strokeDasharray={`${2 * Math.PI * 90}`}
                  strokeDashoffset={`${2 * Math.PI * 90 * (1 - lovePercentage / 100)}`}
                  transform="rotate(-90 100 100)"
                />
              </svg>
              <div className="percentage-text">
                <span className="percentage-number">{lovePercentage}%</span>
                <span className="percentage-emoji">{getEmojiForPercentage(lovePercentage)}</span>
              </div>
            </div>

            <div className="quote-section">
              <p className="funny-quote">{currentQuote}</p>
            </div>

            <div className="compatibility-meter">
              <div className="meter-labels">
                <span>❄️ Ice Cold</span>
                <span>🌡️ Warm</span>
                <span>🔥 Hot</span>
                <span>💥 On Fire!</span>
              </div>
              <div className="meter-bar">
                <div 
                  className="meter-fill"
                  style={{ 
                    width: `${lovePercentage}%`,
                    background: `linear-gradient(90deg, 
                      #6b7280 0%, 
                      #3b82f6 25%, 
                      #8b5cf6 50%, 
                      #ec4899 75%, 
                      #ef4444 100%)`
                  }}
                >
                  <span className="meter-indicator">🔥</span>
                </div>
              </div>
            </div>

            <button onClick={resetCalculator} className="try-again-btn">
              <span className="btn-icon">💘</span>
              Try Another Match
              <span className="btn-icon">💘</span>
            </button>
          </div>
        )}

        <footer className="footer">
          <p>💫 This app is made by some astrologers and programmers to calculate the love percentage of two soul💫</p>
        </footer>
      </div>
    </div>
  );
}

export default App;