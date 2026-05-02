from __future__ import annotations

import torch
import torch.nn.functional as F


def classification_loss(logits: torch.Tensor, labels: torch.Tensor) -> torch.Tensor:
    return F.cross_entropy(logits, labels)


def attention_compactness_loss(attn: torch.Tensor) -> torch.Tensor:
    """
    Encourage focused maps by penalizing dispersion.
    """
    b, _, h, w = attn.shape
    norm = attn / (attn.sum(dim=(2, 3), keepdim=True) + 1e-8)
    ys = torch.linspace(0, 1, h, device=attn.device).view(1, 1, h, 1)
    xs = torch.linspace(0, 1, w, device=attn.device).view(1, 1, 1, w)
    cy = (norm * ys).sum(dim=(2, 3), keepdim=True)
    cx = (norm * xs).sum(dim=(2, 3), keepdim=True)
    spread = ((ys - cy) ** 2 + (xs - cx) ** 2) * norm
    return spread.sum(dim=(2, 3)).mean()


def consistency_loss(attn_a: torch.Tensor, attn_b_aligned: torch.Tensor) -> torch.Tensor:
    """
    Mean squared error between two aligned attention maps.
    """
    return F.mse_loss(attn_a, attn_b_aligned)
