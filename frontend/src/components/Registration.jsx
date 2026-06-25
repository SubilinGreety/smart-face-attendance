import React, { useRef, useState, useCallback } from 'react';

const Registration = () => {
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStream(mediaStream);
      setIsCameraActive(true);
      setError('');
    } catch (err) {
      setError('Could not access camera. Please allow camera permissions.');
    }
  };

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      setIsCameraActive(false);
    }
  }, [stream]);

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    canvas.toBlob((blob) => {
      setCapturedImage(blob);
      stopCamera();
    }, 'image/jpeg', 0.9);
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    startCamera();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!name || !employeeId) {
      setError('Please fill in all fields');
      return;
    }
    if (!capturedImage) {
      setError('Please capture a face photo');
      return;
    }

    try {
      // 1. Create User
      const userRes = await fetch('http://localhost:8000/users/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, employee_id: employeeId })
      });
      
      const userData = await userRes.json();
      if (!userRes.ok) throw new Error(userData.detail || 'Failed to create user');
      
      // 2. Upload Face
      const formData = new FormData();
      formData.append('file', capturedImage, 'face.jpg');
      
      const faceRes = await fetch(`http://localhost:8000/users/${userData.id}/register_face`, {
        method: 'POST',
        body: formData,
      });
      
      const faceData = await faceRes.json();
      if (!faceRes.ok) throw new Error(faceData.detail || 'Failed to register face');
      
      setMessage('User successfully registered with face data!');
      setName('');
      setEmployeeId('');
      setCapturedImage(null);
      
    } catch (err) {
      setError(err.message || 'An error occurred during registration');
    }
  };

  return (
    <div className="animate-fade-in glass-panel" style={{ padding: '2rem', maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>Register New User</h2>
      
      {message && <div style={{ color: 'var(--success-color)', marginBottom: '1rem', textAlign: 'center' }}>{message}</div>}
      {error && <div style={{ color: 'var(--danger-color)', marginBottom: '1rem', textAlign: 'center' }}>{error}</div>}
      
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label>Full Name</label>
          <input 
            type="text" 
            className="input-field" 
            value={name} 
            onChange={e => setName(e.target.value)} 
            placeholder="John Doe"
          />
        </div>
        
        <div className="input-group">
          <label>Employee ID</label>
          <input 
            type="text" 
            className="input-field" 
            value={employeeId} 
            onChange={e => setEmployeeId(e.target.value)} 
            placeholder="EMP001"
          />
        </div>
        
        <div className="input-group" style={{ marginTop: '2rem' }}>
          <label style={{ textAlign: 'center' }}>Face Data Capture</label>
          
          {!isCameraActive && !capturedImage && (
            <div style={{ textAlign: 'center', margin: '1rem 0' }}>
              <button type="button" className="btn" onClick={startCamera}>Open Camera</button>
            </div>
          )}
          
          <div className="camera-container" style={{ display: isCameraActive ? 'block' : 'none', marginBottom: '1rem' }}>
            <video ref={videoRef} autoPlay playsInline muted className="camera-feed" />
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button type="button" className="btn" onClick={capturePhoto}>Capture Photo</button>
            </div>
          </div>
          
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          
          {capturedImage && (
            <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
              <img 
                src={URL.createObjectURL(capturedImage)} 
                alt="Captured Face" 
                style={{ width: '100%', maxWidth: '300px', borderRadius: '8px', border: '2px solid var(--accent-color)' }} 
              />
              <div style={{ marginTop: '1rem' }}>
                <button type="button" className="btn" onClick={retakePhoto} style={{ background: 'var(--text-secondary)' }}>Retake</button>
              </div>
            </div>
          )}
        </div>
        
        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <button type="submit" className="btn btn-success" style={{ width: '100%' }}>Complete Registration</button>
        </div>
      </form>
    </div>
  );
};

export default Registration;
