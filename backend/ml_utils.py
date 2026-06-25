import cv2
import numpy as np
import json

# Load the built-in Haar Cascade for face detection
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')

def get_face_encoding(image_bytes):
    """
    Detects a face and returns a flattened, normalized grayscale array of the face 
    as a JSON string. This acts as our lightweight 'encoding' for the MVP.
    """
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        return None
        
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Detect faces
    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(50, 50))
    if len(faces) == 0:
        return None
        
    # Take the first face
    (x, y, w, h) = faces[0]
    face_roi = gray[y:y+h, x:x+w]
    
    # Resize to a standard size for comparison (e.g., 100x100)
    face_resized = cv2.resize(face_roi, (100, 100))
    
    # Flatten and normalize
    flattened = face_resized.flatten().astype(float)
    flattened /= 255.0
    
    return json.dumps(flattened.tolist())

def match_face(live_image_bytes, known_encodings_dict, threshold=0.08):
    """
    Compares the live face against known encodings using Mean Squared Error (MSE).
    """
    nparr = np.frombuffer(live_image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        return None
        
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(50, 50))
    
    if len(faces) == 0:
        return None
        
    (x, y, w, h) = faces[0]
    face_roi = gray[y:y+h, x:x+w]
    face_resized = cv2.resize(face_roi, (100, 100))
    
    live_flattened = face_resized.flatten().astype(float)
    live_flattened /= 255.0
    
    best_match_user = None
    lowest_error = float('inf')
    
    for user_id, encoding_str in known_encodings_dict.items():
        if not encoding_str or encoding_str == "[]":
            continue
            
        try:
            known_encoding = np.array(json.loads(encoding_str))
            
            # Calculate Mean Squared Error (MSE)
            mse = np.mean((known_encoding - live_flattened) ** 2)
            
            if mse < lowest_error and mse < threshold:
                lowest_error = mse
                best_match_user = user_id
        except Exception as e:
            print(f"Error matching user {user_id}: {e}")
            continue
            
    return best_match_user
