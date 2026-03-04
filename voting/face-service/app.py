"""
Smart Secure Voting System – Face Recognition Microservice
Uses OpenCV + face_recognition (dlib) to enroll and verify voter face encodings.
Run: python app.py
"""

import os
import pickle
import numpy as np
import face_recognition
import cv2
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
import io

app = Flask(__name__)
CORS(app)

FACES_DIR = os.path.join(os.path.dirname(__file__), 'faces')
os.makedirs(FACES_DIR, exist_ok=True)

# ────────────────────────────────────────────────────────────────────
def encoding_path(voter_id: str) -> str:
    return os.path.join(FACES_DIR, f"voter_{voter_id}.pkl")

def load_image_from_request(file_storage) -> np.ndarray:
    """Convert a Flask FileStorage object to an RGB numpy array."""
    pil_img = Image.open(io.BytesIO(file_storage.read())).convert('RGB')
    return np.array(pil_img)

# ── POST /enroll ─────────────────────────────────────────────────────
@app.route('/enroll', methods=['POST'])
def enroll():
    voter_id = request.form.get('voter_id')
    photo    = request.files.get('photo')

    if not voter_id or not photo:
        return jsonify({'success': False, 'message': 'voter_id and photo are required'}), 400

    try:
        img = load_image_from_request(photo)
        encodings = face_recognition.face_encodings(img)

        if len(encodings) == 0:
            return jsonify({'success': False, 'message': 'No face detected in the image. Please use a clear front-facing photo.'}), 400

        if len(encodings) > 1:
            return jsonify({'success': False, 'message': 'Multiple faces detected. Please use a photo with only one person.'}), 400

        enc_path = encoding_path(voter_id)
        with open(enc_path, 'wb') as f:
            pickle.dump(encodings[0], f)

        return jsonify({'success': True, 'message': 'Face enrolled successfully', 'encoding_path': enc_path})

    except Exception as e:
        return jsonify({'success': False, 'message': f'Enrollment error: {str(e)}'}), 500

# ── POST /verify ─────────────────────────────────────────────────────
@app.route('/verify', methods=['POST'])
def verify():
    voter_id = request.form.get('voter_id')
    photo    = request.files.get('photo')

    if not voter_id or not photo:
        return jsonify({'success': False, 'message': 'voter_id and photo are required'}), 400

    enc_path = encoding_path(voter_id)
    if not os.path.exists(enc_path):
        return jsonify({'success': False, 'message': 'No face enrolled for this voter. Please contact admin.'}), 404

    try:
        with open(enc_path, 'rb') as f:
            stored_encoding = pickle.load(f)

        img = load_image_from_request(photo)
        live_encodings = face_recognition.face_encodings(img)

        if len(live_encodings) == 0:
            return jsonify({'success': False, 'message': 'No face detected in the captured image', 'match': False, 'confidence': 0}), 400

        live_encoding = live_encodings[0]

        # Euclidean distance – lower is better (threshold: 0.6)
        distance = face_recognition.face_distance([stored_encoding], live_encoding)[0]
        match    = bool(distance < 0.5)       # stricter threshold for voting
        confidence = max(0.0, round((1 - distance) * 100, 2))

        return jsonify({
            'success':    True,
            'match':      match,
            'confidence': confidence,
            'distance':   round(float(distance), 4),
        })

    except Exception as e:
        return jsonify({'success': False, 'message': f'Verification error: {str(e)}', 'match': False}), 500

# ── GET /health ───────────────────────────────────────────────────────
@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'Face Recognition Microservice'})

# ── GET /enrolled ─────────────────────────────────────────────────────
@app.route('/enrolled', methods=['GET'])
def enrolled():
    files  = os.listdir(FACES_DIR)
    voters = [f.replace('voter_', '').replace('.pkl', '') for f in files if f.endswith('.pkl')]
    return jsonify({'success': True, 'enrolled_voters': voters, 'count': len(voters)})

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8000))
    print(f"🤖  Face Recognition Service running on http://localhost:{port}")
    app.run(host='0.0.0.0', port=port, debug=os.environ.get('DEBUG', 'false').lower() == 'true')
