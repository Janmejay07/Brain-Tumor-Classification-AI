"""
Generate a minimal dummy model for testing the API.
This is for integration testing only - use real trained models in production.
"""
import os
import torch
from app.models.network import AttentionTumorCNN

# Create artifacts directory
os.makedirs("artifacts", exist_ok=True)

# Create a minimal model
model = AttentionTumorCNN(num_classes=4)

# Save model checkpoint
checkpoint = {
    "state_dict": model.state_dict(),
    "num_classes": 4,
    "model_name": "dummy_model_for_testing"
}

torch.save(checkpoint, "artifacts/model.pt")
print("✅ Created dummy model at artifacts/model.pt")
print("   This is for testing only. Train a real model for production.")
