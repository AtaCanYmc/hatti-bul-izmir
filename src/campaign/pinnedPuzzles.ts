import type { PinnedPuzzle } from "../challenges/index.js";

/**
 * Pinned puzzle definitions (D-019). The generator seeds on the dataset version, so any data
 * change reshuffles every generated puzzle. These are the puzzles players already had on dataset
 * 2026.12.21-izmir-m5: the 30 campaign levels (saved progress is keyed by level id), the launch
 * dailies and the intro tour. Their stops and rules stay fixed; best routes and scores follow the
 * current data. Extracted from generator 2.0.0 output on that dataset; do not edit by hand.
 */
export const PINNED_CAMPAIGN: Readonly<Record<string, PinnedPuzzle>> = {
  "konak-1": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-konak-1-0",
    "templateId": "direct_commute",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "eshot:12065",
    "destinationStopId": "eshot:41087",
    "constraints": {
      "maxTransfers": 1
    }
  },
  "konak-2": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-konak-2-0",
    "templateId": "direct_commute",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "eshot:40415",
    "destinationStopId": "eshot:40458",
    "constraints": {
      "maxTransfers": 1
    }
  },
  "konak-3": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-konak-3-0",
    "templateId": "direct_commute",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "eshot:12884",
    "destinationStopId": "eshot:10660",
    "constraints": {
      "maxTransfers": 1
    }
  },
  "konak-4": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-konak-4-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "eshot:15532",
    "destinationStopId": "metro:11",
    "constraints": {
      "maxTransfers": 3
    }
  },
  "konak-5": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-konak-5-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "izban:23",
    "destinationStopId": "vapur:3",
    "constraints": {
      "maxTransfers": 4
    }
  },
  "konak-6": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-konak-6-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "metro:1",
    "destinationStopId": "eshot:10625",
    "constraints": {
      "maxTransfers": 3
    }
  },
  "karsiyaka-1": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-karsiyaka-1-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "tram:13",
    "destinationStopId": "eshot:12063",
    "constraints": {
      "maxTransfers": 3
    }
  },
  "karsiyaka-2": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-karsiyaka-2-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "eshot:12070",
    "destinationStopId": "izban:23",
    "constraints": {
      "maxTransfers": 3
    }
  },
  "karsiyaka-3": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-karsiyaka-3-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "tram:30",
    "destinationStopId": "eshot:12057",
    "constraints": {
      "maxTransfers": 5
    }
  },
  "karsiyaka-4": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-karsiyaka-4-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "tram:32",
    "destinationStopId": "eshot:10182",
    "constraints": {
      "maxTransfers": 3
    }
  },
  "karsiyaka-5": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-karsiyaka-5-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "metro:2",
    "destinationStopId": "eshot:10635",
    "constraints": {
      "maxTransfers": 2
    }
  },
  "karsiyaka-6": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-karsiyaka-6-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "medium",
    "simulatedDisruption": false,
    "startStopId": "tram:39",
    "destinationStopId": "metro:6",
    "constraints": {
      "maxTransfers": 2
    }
  },
  "bornova-1": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-bornova-1-0",
    "templateId": "waypoint_detour",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "eshot:50037",
    "destinationStopId": "eshot:50042",
    "constraints": {
      "requiredStopIds": [
        "eshot:50317"
      ]
    }
  },
  "bornova-2": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-bornova-2-0",
    "templateId": "waypoint_detour",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "eshot:12065",
    "destinationStopId": "eshot:40415",
    "constraints": {
      "requiredStopIds": [
        "eshot:40009"
      ]
    }
  },
  "bornova-3": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-bornova-3-0",
    "templateId": "waypoint_detour",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "metro:9",
    "destinationStopId": "tram:7",
    "constraints": {
      "requiredStopIds": [
        "izban:35"
      ]
    }
  },
  "bornova-4": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-bornova-4-0",
    "templateId": "waypoint_detour",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "eshot:10654",
    "destinationStopId": "eshot:10636",
    "constraints": {
      "requiredStopIds": [
        "eshot:10640"
      ]
    }
  },
  "bornova-5": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-bornova-5-0",
    "templateId": "waypoint_detour",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "eshot:50033",
    "destinationStopId": "eshot:50044",
    "constraints": {
      "requiredStopIds": [
        "eshot:50313"
      ]
    }
  },
  "bornova-6": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-bornova-6-0",
    "templateId": "waypoint_detour",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "tram:5",
    "destinationStopId": "tram:25",
    "constraints": {
      "requiredStopIds": [
        "vapur:1"
      ]
    }
  },
  "balcova-1": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-balcova-1-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "tram:34",
    "destinationStopId": "vapur:7",
    "constraints": {
      "forbiddenStopIds": [
        "vapur:3"
      ]
    }
  },
  "balcova-2": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-balcova-2-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "izban:27",
    "destinationStopId": "tram:1",
    "constraints": {
      "forbiddenStopIds": [
        "izban:34"
      ]
    }
  },
  "balcova-3": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-balcova-3-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "tram:31",
    "destinationStopId": "vapur:7",
    "constraints": {
      "forbiddenStopIds": [
        "vapur:3"
      ]
    }
  },
  "balcova-4": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-balcova-4-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "eshot:12068",
    "destinationStopId": "tram:16",
    "constraints": {
      "forbiddenStopIds": [
        "tram:7"
      ]
    }
  },
  "balcova-5": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-balcova-5-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "metro:18",
    "destinationStopId": "tram:9",
    "constraints": {
      "forbiddenStopIds": [
        "tram:21"
      ]
    }
  },
  "balcova-6": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-balcova-6-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "izban:26",
    "destinationStopId": "tram:1",
    "constraints": {
      "forbiddenStopIds": [
        "izban:34"
      ]
    }
  },
  "korfez-1": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-korfez-1-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "metro:10",
    "destinationStopId": "tram:7",
    "constraints": {
      "maxTransfers": 3
    }
  },
  "korfez-2": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-korfez-2-0",
    "templateId": "waypoint_detour",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "eshot:10665",
    "destinationStopId": "eshot:12879",
    "constraints": {
      "requiredStopIds": [
        "eshot:12877"
      ]
    }
  },
  "korfez-3": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-korfez-3-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "eshot:10240",
    "destinationStopId": "tram:16",
    "constraints": {
      "forbiddenStopIds": [
        "tram:7"
      ]
    }
  },
  "korfez-4": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-korfez-4-0",
    "templateId": "multimodal_tradeoff",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "eshot:12066",
    "destinationStopId": "tram:1",
    "constraints": {
      "maxTransfers": 3
    }
  },
  "korfez-5": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-korfez-5-0",
    "templateId": "waypoint_detour",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "tram:51",
    "destinationStopId": "tram:38",
    "constraints": {
      "requiredStopIds": [
        "tram:44"
      ]
    }
  },
  "korfez-6": {
    "mode": "scenario",
    "seed": "campaign-1.0.0-korfez-6-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "izban:34",
    "destinationStopId": "tram:1",
    "constraints": {
      "forbiddenStopIds": [
        "izban:21"
      ]
    }
  }
};

/** Dailies already played before the data change; later dates are generated from current data. */
export const PINNED_DAILIES: Readonly<Record<string, PinnedPuzzle>> = {
  "2026-12-21": {
    "mode": "daily",
    "seed": "daily-2026-12-21",
    "templateId": "multimodal_tradeoff",
    "difficulty": "medium",
    "simulatedDisruption": false,
    "startStopId": "metro:22",
    "destinationStopId": "tram:10",
    "constraints": {
      "maxTransfers": 2
    }
  },
  "2026-12-22": {
    "mode": "daily",
    "seed": "daily-2026-12-22",
    "templateId": "direct_commute",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "tram:14",
    "destinationStopId": "tram:20",
    "constraints": {
      "maxTransfers": 1
    }
  }
};

export const PINNED_INTRO: PinnedPuzzle = {
  "mode": "free_journey",
  "seed": "tanitim-173",
  "templateId": "direct_commute",
  "difficulty": "medium",
  "simulatedDisruption": false,
  "startStopId": "tram:21",
  "destinationStopId": "tram:8",
  "constraints": {
    "maxTransfers": 1
  }
};
