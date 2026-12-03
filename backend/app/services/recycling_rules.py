"""
Configurable recycling rules module.

Kept strictly decoupled from the PyTorch MobileNetV3-Large model so disposal
guidance and recycling statuses can be updated or overridden without retraining.
"""

from dataclasses import dataclass
import json
import logging
from pathlib import Path
from typing import Dict, Optional

logger = logging.getLogger(__name__)

STATUS_RECYCLABLE = "Recyclable"
STATUS_CONDITIONALLY_RECYCLABLE = "Conditionally Recyclable"
STATUS_NOT_RECYCLABLE = "Generally Not Recyclable"

VALID_STATUSES = {
    STATUS_RECYCLABLE,
    STATUS_CONDITIONALLY_RECYCLABLE,
    STATUS_NOT_RECYCLABLE,
}

DEFAULT_VARIABILITY_NOTE = (
    "Recycling rules vary by location, material composition, contamination level, "
    "and local collection facilities. Always verify against your municipal guidelines."
)

AI_DISCLAIMER = (
    "The AI identifies the likely visual waste category from the image rather than "
    "measuring exact chemical composition, resin codes, or local recycling eligibility."
)


@dataclass(frozen=True)
class RecyclingRule:
    category: str
    recycling_status: str
    disposal_guidance: str
    explanation: str
    local_variability_note: str = DEFAULT_VARIABILITY_NOTE


DEFAULT_RULES: Dict[str, RecyclingRule] = {
    "Cardboard": RecyclingRule(
        category="Cardboard",
        recycling_status=STATUS_RECYCLABLE,
        disposal_guidance="Generally recyclable if clean and dry",
        explanation=(
            "Visually matches cardboard packaging. Flatten clean, dry boxes before placing them "
            "in paper/cardboard recycling; grease-soaked or wet cardboard is typically rejected. "
            + AI_DISCLAIMER
        ),
    ),
    "Food Organics": RecyclingRule(
        category="Food Organics",
        recycling_status=STATUS_CONDITIONALLY_RECYCLABLE,
        disposal_guidance="Compost or use an organic-waste collection service where available",
        explanation=(
            "Visually matches organic food scraps. Keep out of dry recycling bins to prevent "
            "contamination, and compost or place in municipal organics collection where offered. "
            + AI_DISCLAIMER
        ),
    ),
    "Glass": RecyclingRule(
        category="Glass",
        recycling_status=STATUS_RECYCLABLE,
        disposal_guidance="Generally recyclable through appropriate glass collection programs",
        explanation=(
            "Visually matches glass items. Rinse containers and follow local sorting rules, as some "
            "programs separate by color or exclude heat-resistant/window glass. "
            + AI_DISCLAIMER
        ),
    ),
    "Metal": RecyclingRule(
        category="Metal",
        recycling_status=STATUS_RECYCLABLE,
        disposal_guidance="Generally recyclable through suitable metal collection programs",
        explanation=(
            "Visually matches metal cans, foil, or scrap. Empty and rinse food/beverage containers "
            "before recycling; pressurized or mixed-material items may require special handling. "
            + AI_DISCLAIMER
        ),
    ),
    "Miscellaneous Trash": RecyclingRule(
        category="Miscellaneous Trash",
        recycling_status=STATUS_NOT_RECYCLABLE,
        disposal_guidance="Not recyclable by default; check for specialist disposal options",
        explanation=(
            "Visually matches mixed or uncategorized waste. A definitive recycling outcome cannot be "
            "determined from an image alone—avoid wish-cycling and check if the item contains "
            "batteries, electronics, or hazardous components that need specialist drop-off. "
            + AI_DISCLAIMER
        ),
    ),
    "Paper": RecyclingRule(
        category="Paper",
        recycling_status=STATUS_RECYCLABLE,
        disposal_guidance="Generally recyclable if clean and dry",
        explanation=(
            "Visually matches paper material. Clean, dry paper is widely accepted in paper streams, "
            "whereas laminated, thermal-coated, or food-soiled paper is usually excluded. "
            + AI_DISCLAIMER
        ),
    ),
    "Plastic": RecyclingRule(
        category="Plastic",
        recycling_status=STATUS_CONDITIONALLY_RECYCLABLE,
        disposal_guidance="Depends on the plastic type and local recycling facilities",
        explanation=(
            "Visually matches plastic, but recyclability cannot be definitively determined from an image "
            "alone. Check the resin identification code (e.g., #1 PET, #2 HDPE vs. #3–#7 films/multi-layer) "
            "and ensure the item is empty and clean before following local acceptance rules. "
            + AI_DISCLAIMER
        ),
    ),
    "Textile Trash": RecyclingRule(
        category="Textile Trash",
        recycling_status=STATUS_CONDITIONALLY_RECYCLABLE,
        disposal_guidance="Reuse or textile recycling where available; otherwise check local disposal rules",
        explanation=(
            "Visually matches fabric or textile waste. Recyclability cannot be guaranteed from a photo "
            "alone because fiber blends and contamination matter—donate clean wearable items, use "
            "dedicated textile drop-off bins, and never place textiles in standard curbside recycling. "
            + AI_DISCLAIMER
        ),
    ),
    "Vegetation": RecyclingRule(
        category="Vegetation",
        recycling_status=STATUS_CONDITIONALLY_RECYCLABLE,
        disposal_guidance="Compost or use green-waste collection where available",
        explanation=(
            "Visually matches yard or plant trimmings. Divert from landfills via home composting or "
            "municipal green-waste collection where available rather than dry recycling streams. "
            + AI_DISCLAIMER
        ),
    ),
}


class RecyclingRulesEngine:
    """Loads default rules and optional JSON overrides without touching the AI model."""

    def __init__(self, rules_override_path: Optional[Path] = None) -> None:
        self._rules: Dict[str, RecyclingRule] = dict(DEFAULT_RULES)
        if rules_override_path and rules_override_path.exists():
            self._load_overrides(rules_override_path)

    def _load_overrides(self, path: Path) -> None:
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(raw, dict):
                logger.warning("Recycling rules override file %s must be a JSON object.", path)
                return
            for category, entry in raw.items():
                if not isinstance(entry, dict):
                    continue
                status = entry.get("recycling_status", STATUS_CONDITIONALLY_RECYCLABLE)
                if status not in VALID_STATUSES:
                    logger.warning("Invalid recycling status '%s' for '%s'; skipping.", status, category)
                    continue
                base = self._rules.get(category)
                self._rules[category] = RecyclingRule(
                    category=category,
                    recycling_status=status,
                    disposal_guidance=entry.get(
                        "disposal_guidance",
                        base.disposal_guidance if base else "Check local disposal guidelines",
                    ),
                    explanation=entry.get(
                        "explanation",
                        base.explanation if base else AI_DISCLAIMER,
                    ),
                    local_variability_note=entry.get(
                        "local_variability_note",
                        base.local_variability_note if base else DEFAULT_VARIABILITY_NOTE,
                    ),
                )
        except Exception as exc:
            logger.warning("Failed to load recycling rules override %s: %s", path, exc)

    def get_rule(self, category: str) -> RecyclingRule:
        if category in self._rules:
            return self._rules[category]
        return RecyclingRule(
            category=category,
            recycling_status=STATUS_CONDITIONALLY_RECYCLABLE,
            disposal_guidance="Check local waste and recycling guidelines for this material",
            explanation=(
                f"Category '{category}' does not have a custom rule configured. " + AI_DISCLAIMER
            ),
        )

    def list_rules(self) -> Dict[str, RecyclingRule]:
        return dict(self._rules)
