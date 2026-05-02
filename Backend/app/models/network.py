from __future__ import annotations

import torch
import torch.nn as nn
import torch.nn.functional as F


class AttentionTumorCNN(nn.Module):
    def __init__(self, num_classes: int = 4):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(3, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(64, 128, kernel_size=3, padding=1),
            nn.BatchNorm2d(128),
            nn.ReLU(inplace=True),
            nn.MaxPool2d(2),
            nn.Conv2d(128, 256, kernel_size=3, padding=1),
            nn.BatchNorm2d(256),
            nn.ReLU(inplace=True),
        )
        self.gap = nn.AdaptiveAvgPool2d(1)
        self.classifier = nn.Linear(256, num_classes)

    def forward(self, x: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
        fmap = self.features(x)
        pooled = self.gap(fmap).flatten(1)
        logits = self.classifier(pooled)
        return logits, fmap

    def attention_map(self, fmap: torch.Tensor, logits: torch.Tensor, target_idx: torch.Tensor | None = None) -> torch.Tensor:
        """
        Grad-CAM inspired differentiable attention approximation:
        class-specific linear weights over feature maps.
        """
        if target_idx is None:
            target_idx = torch.argmax(logits, dim=1)
        class_w = self.classifier.weight[target_idx]
        class_w = class_w.view(class_w.size(0), class_w.size(1), 1, 1)
        cam = torch.sum(class_w * fmap, dim=1, keepdim=True)
        cam = F.relu(cam)
        cam = cam / (cam.amax(dim=(2, 3), keepdim=True) + 1e-8)
        return cam
