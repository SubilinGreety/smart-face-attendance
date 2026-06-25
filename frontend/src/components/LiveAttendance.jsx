import React, { useRef, useState, useEffect, useCallback } from 'react';

const LiveAttendance = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [stream, setStream] = useState(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStream(mediaStream);
      setError('');
    } catch (err) {
      setError('Could not access camera. Please allow camera permissions.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const recognizeFace = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Get image as blob
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      
      const formData = new FormData();
      formData.append('file', blob, 'frame.jpg');

      try {
        const response = await fetch('http://localhost:8000/attendance/recognize', {
          method: 'POST',
          body: formData,
        });
        
        const data = await response.json();
        if (response.ok) {
          setMessage(data.message);
          setError('');
        } else {
          setError(data.detail || 'Failed to recognize face');
          setMessage('');
        }
      } catch (err) {
        setError('Connection to server failed');
      }
    }, 'image/jpeg', 0.8);
  }, []);

  useEffect(() => {
    let interval;
    if (isRecognizing) {
      interval = setInterval(recognizeFace, 3000); // Check every 3 seconds
    }
    return () => clearInterval(interval);
  }, [isRecognizing, recognizeFace]);

  return (
    <div className="animate-fade-in glass-panel" style={{ padding: '2rem' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>Live Attendance Kiosk</h2>
      
      <div className="camera-container" style={{ marginBottom: '2rem' }}>
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="camera-feed"
        />
        <div className="camera-overlay"></div>
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>

      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        {message && <div style={{ color: 'var(--success-color)', marginBottom: '1rem', fontWeight: 500 }}>{message}</div>}
        {error && <div style={{ color: 'var(--danger-color)', marginBottom: '1rem', fontWeight: 500 }}>{error}</div>}
        
        <button 
          className={`btn ${isRecognizing ? 'btn-success' : ''}`}
          onClick={() => setIsRecognizing(!isRecognizing)}
        >
          {isRecognizing ? 'Stop Recognition' : 'Start Auto Recognition'}
        </button>
      </div>
      
      <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
        Position your face within the frame. The system will automatically scan every few seconds when started.
      </p>
    </div>
  );
};

export default LiveAttendance;
