
import { useEffect, useState } from 'react';

export default function ProgressCircle({ current, target, size = 200 }) {
  const [animatedPercentage, setAnimatedPercentage] = useState(0);
  const [animatedCurrent, setAnimatedCurrent] = useState(0);
  
  const actualPercentage = Math.min(100, (current / target) * 100);
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedPercentage / 100) * circumference;

  // Animate the progress on mount and when values change
  useEffect(() => {
    const duration = 1500; // 1.5 seconds
    const steps = 60;
    const stepDuration = duration / steps;
    
    let currentStep = 0;
    const startPercentage = animatedPercentage;
    const startCurrent = animatedCurrent;
    const targetPercentage = actualPercentage;
    const targetCurrent = current;
    
    const timer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      const easeProgress = 1 - Math.pow(1 - progress, 3); // Ease out cubic
      
      setAnimatedPercentage(startPercentage + (targetPercentage - startPercentage) * easeProgress);
      setAnimatedCurrent(Math.round(startCurrent + (targetCurrent - startCurrent) * easeProgress));
      
      if (currentStep >= steps) {
        clearInterval(timer);
        setAnimatedPercentage(targetPercentage);
        setAnimatedCurrent(targetCurrent);
      }
    }, stepDuration);
    
    return () => clearInterval(timer);
  }, [current, target, actualPercentage]);

  // Determine color and status based on percentage
  let color = 'var(--primary-color)';
  let glowColor = 'rgba(99, 102, 241, 0.3)';
  let status = 'In Progress';
  
  if (animatedPercentage > 110) {
    color = 'var(--error-color)';
    glowColor = 'rgba(239, 68, 68, 0.3)';
    status = 'Over Target';
  } else if (animatedPercentage >= 90 && animatedPercentage <= 110) {
    color = 'var(--success-color)';
    glowColor = 'rgba(16, 185, 129, 0.3)';
    status = 'On Track';
  } else if (animatedPercentage < 90 && animatedPercentage > 0) {
    color = 'var(--warning-color)';
    glowColor = 'rgba(245, 158, 11, 0.3)';
    status = 'Under Target';
  }

  return (
    <div style={{ 
      position: 'relative',
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center'
    }}>
      <svg 
        width={size} 
        height={size} 
        style={{ 
          transform: 'rotate(-90deg)',
          filter: `drop-shadow(0 0 10px ${glowColor})`
        }}
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(229, 231, 235, 0.3)"
          strokeWidth="12"
        />
        
        {/* Glow effect circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={glowColor}
          strokeWidth="16"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{ 
            transition: 'all 0.3s ease',
            opacity: 0.5
          }}
        />
        
        {/* Main progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{ 
            transition: 'all 0.3s ease',
            animation: animatedPercentage > 0 ? 'pulse 2s infinite' : 'none'
          }}
        />
        
        {/* Animated dots for extra flair */}
        {animatedPercentage > 0 && (
          <circle
            cx={size / 2 + radius * Math.cos((animatedPercentage / 100) * 2 * Math.PI - Math.PI / 2)}
            cy={size / 2 + radius * Math.sin((animatedPercentage / 100) * 2 * Math.PI - Math.PI / 2)}
            r="6"
            fill={color}
            style={{
              animation: 'bounce 1s infinite',
              filter: `drop-shadow(0 0 6px ${color})`
            }}
          />
        )}
      </svg>

      {/* Text in center */}
      <div style={{
        position: 'absolute',
        textAlign: 'center',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)'
      }}>
        <p style={{ 
          fontSize: size > 150 ? '2.5rem' : '2rem', 
          fontWeight: '700', 
          color: 'var(--gray-800)',
          marginBottom: '0.25rem',
          textShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          {Math.round(animatedPercentage)}%
        </p>
        <p style={{ 
          fontSize: size > 150 ? '0.875rem' : '0.75rem', 
          color: 'var(--gray-600)',
          fontWeight: '500'
        }}>
          {animatedCurrent} / {target}
        </p>
        <p style={{ 
          fontSize: size > 150 ? '0.75rem' : '0.625rem', 
          color: color,
          fontWeight: '600',
          marginTop: '0.25rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          {status}
        </p>
      </div>
      
      {/* Pulse animation styles */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        
        @keyframes bounce {
          0%, 20%, 53%, 80%, 100% { transform: translate3d(0,0,0); }
          40%, 43% { transform: translate3d(0, -4px, 0); }
          70% { transform: translate3d(0, -2px, 0); }
          90% { transform: translate3d(0, -1px, 0); }
        }
      `}</style>
    </div>
  );
}
