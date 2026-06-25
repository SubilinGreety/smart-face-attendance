from fastapi import FastAPI, Depends, HTTPException, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import models
import database
import ml_utils
from pydantic import BaseModel
import datetime

# Create database tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Smart Face Recognition Attendance System")

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

class UserCreate(BaseModel):
    name: str
    employee_id: str

@app.get("/")
def read_root():
    return {"message": "Welcome to the Smart Face Recognition Attendance API"}

@app.post("/users/")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.employee_id == user.employee_id).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Employee ID already registered")
    
    new_user = models.User(name=user.name, employee_id=user.employee_id, face_encoding="[]")
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.get("/users/")
def get_users(db: Session = Depends(get_db)):
    return db.query(models.User).all()

@app.get("/attendance/analytics/")
def get_attendance_analytics(db: Session = Depends(get_db)):
    attendances = db.query(models.Attendance).all()
    # Simple analytics grouping
    records = []
    for att in attendances:
        records.append({
            "id": att.id,
            "user": att.user.name,
            "employee_id": att.user.employee_id,
            "timestamp": att.timestamp,
            "status": att.status
        })
    return {"total_records": len(records), "history": records}

@app.post("/users/{user_id}/register_face")
async def register_face(user_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    contents = await file.read()
    encoding_json = ml_utils.get_face_encoding(contents)
    
    if not encoding_json:
        raise HTTPException(status_code=400, detail="No face detected in the image")
        
    user.face_encoding = encoding_json
    db.commit()
    return {"message": "Face registered successfully"}

@app.post("/attendance/recognize")
async def recognize_and_mark_attendance(file: UploadFile = File(...), db: Session = Depends(get_db)):
    # Get all users with registered faces
    users = db.query(models.User).filter(models.User.face_encoding != "[]").all()
    known_encodings = {u.id: u.face_encoding for u in users if u.face_encoding}
    
    if not known_encodings:
        raise HTTPException(status_code=400, detail="No registered faces in the system")
        
    contents = await file.read()
    matched_user_id = ml_utils.match_face(contents, known_encodings)
    
    if matched_user_id:
        user = db.query(models.User).filter(models.User.id == matched_user_id).first()
        
        # Check if already marked present recently (e.g. within last 1 hour)
        one_hour_ago = datetime.datetime.utcnow() - datetime.timedelta(hours=1)
        recent_attendance = db.query(models.Attendance).filter(
            models.Attendance.user_id == user.id,
            models.Attendance.timestamp >= one_hour_ago
        ).first()
        
        if recent_attendance:
            return {"message": f"Attendance already marked for {user.name} recently", "user": user.name}
            
        # Mark attendance
        new_attendance = models.Attendance(user_id=user.id, status="present")
        db.add(new_attendance)
        db.commit()
        return {"message": f"Attendance marked for {user.name}", "user": user.name}
        
    raise HTTPException(status_code=404, detail="Face not recognized")
