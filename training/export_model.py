"""Export weights from a future Python trainer for the amp 0918. No ML runtime required."""
import argparse
import json
import math
from pathlib import Path
import re

MODELS = Path(__file__).resolve().parents[1] / "models"
FORMAT = "riffroom.neuralpi.v1"
ARCHITECTURE = {
    "model": "SimpleRNN", "unit_type": "LSTM", "num_layers": 1,
    "input_size": 1, "hidden_size": 20, "output_size": 1,
    "skip": 1, "bias_fl": True,
}
SHAPES = {
    "rec.weight_ih_l0": (80, 1), "rec.weight_hh_l0": (80, 20),
    "rec.bias_ih_l0": (80,), "rec.bias_hh_l0": (80,),
    "lin.weight": (1, 20), "lin.bias": (1,),
}


def check_tensor(value, shape):
    if not shape:
        return type(value) in (float, int) and abs(value) <= 3.4028234663852886e38
    return (isinstance(value, list) and len(value) == shape[0]
            and all(check_tensor(v, shape[1:]) for v in value))


def make_preset(network, *, model_id, name, detail, level, sample_rate):
    """Receive a JSON-compatible snapshot, never a serialized Python object."""
    if sample_rate != 44100:
        raise ValueError("Only mono 44100 Hz is supported")
    if not re.fullmatch("[a-z0-9-]+", model_id) or model_id in {"mesa", "princeton", "soldano"}:
        raise ValueError("Use a unique lowercase model ID with letters, digits and hyphens")
    if not name.strip() or not math.isfinite(level) or not 0 < level <= 4:
        raise ValueError("Provide a name and output level in (0, 4]")
    config = network.get("model_data")
    state = network.get("state_dict")
    if not isinstance(config, dict) or not isinstance(state, dict):
        raise ValueError("Expected model_data and state_dict")
    for key, expected in ARCHITECTURE.items():
        if type(config.get(key)) is not type(expected) or config[key] != expected:
            raise ValueError(f"Unsupported architecture field: {key}")
    for key, shape in SHAPES.items():
        if not check_tensor(state.get(key), shape):
            raise ValueError(f"Expected finite tensor {key} with shape {shape}")
    return {
        "format": FORMAT, "id": model_id, "name": name.strip(), "detail": detail,
        "sampleRate": sample_rate, "level": level,
        "network": {"model_data": ARCHITECTURE, "state_dict": {k: state[k] for k in SHAPES}},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("weights", type=Path)
    parser.add_argument("--id", dest="model_id", required=True)
    parser.add_argument("--name", required=True)
    parser.add_argument("--detail", default="Custom LSTM")
    parser.add_argument("--level", type=float, required=True)
    parser.add_argument("--sample-rate", type=int, required=True)
    parser.add_argument("--output-dir", type=Path, default=MODELS / "custom")
    args = parser.parse_args()
    try:
        network = json.loads(args.weights.read_text(encoding="utf-8"))
        if not isinstance(network, dict):
            raise ValueError("Expected a JSON object")
        preset = make_preset(network, model_id=args.model_id, name=args.name, detail=args.detail,
                             level=args.level, sample_rate=args.sample_rate)
        data = json.dumps(preset, ensure_ascii=False, allow_nan=False)
        args.output_dir.mkdir(parents=True, exist_ok=True)
        target = args.output_dir / (args.model_id + ".json")
        with target.open("x", encoding="utf-8") as output:
            output.write(data)
        print(target)
    except (OSError, ValueError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
