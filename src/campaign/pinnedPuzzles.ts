import type { PinnedPuzzle } from "../challenges/index.js";

/**
 * Pinned puzzle definitions (D-019). The generator seeds on the dataset version, so any data
 * change reshuffles every generated puzzle. These are the puzzles players already had on dataset
 * 2026.12.21-izmir-m5: the 30 campaign levels (saved progress is keyed by level id), the launch
 * dailies and the intro tour. Their stops and rules stay fixed; best routes and scores follow the
 * current data. Extracted from generator 2.0.0 output on that dataset; do not edit by hand.
 *
 * Campaign revision 2 (D-020) replaced nine levels that offered fewer than two real choices
 * (konak-1..3, bornova-1, -2, -4, -5, korfez-2, korfez-6) with puzzles picked on dataset
 * 2026.12.22-izmir-m14 to match their titles and, where the data allows, their chapter's district.
 * Their seeds start with "campaign-2.0.0-". See CAMPAIGN_REVISIONS in storage.ts.
 */
export const PINNED_CAMPAIGN: Readonly<Record<string, PinnedPuzzle>> = {
  "konak-1": {
    "mode": "scenario",
    "seed": "campaign-2.0.0-konak-1",
    "templateId": "direct_commute",
    "difficulty": "easy",
    "simulatedDisruption": false,
    "startStopId": "tram:9",
    "destinationStopId": "eshot:15532",
    "constraints": {
      "maxTransfers": 1
    }
  },
  "konak-2": {
    "mode": "scenario",
    "seed": "campaign-2.0.0-konak-2",
    "templateId": "direct_commute",
    "difficulty": "medium",
    "simulatedDisruption": false,
    "startStopId": "eshot:15532",
    "destinationStopId": "izban:34",
    "constraints": {
      "maxTransfers": 1
    }
  },
  "konak-3": {
    "mode": "scenario",
    "seed": "campaign-2.0.0-konak-3",
    "templateId": "direct_commute",
    "difficulty": "medium",
    "simulatedDisruption": false,
    "startStopId": "metro:4",
    "destinationStopId": "tram:39",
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
    "seed": "campaign-2.0.0-bornova-1",
    "templateId": "waypoint_detour",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "tram:2",
    "destinationStopId": "izban:19",
    "constraints": {
      "requiredStopIds": [
        "tram:22"
      ]
    }
  },
  "bornova-2": {
    "mode": "scenario",
    "seed": "campaign-2.0.0-bornova-2-76",
    "templateId": "waypoint_detour",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "tram:6",
    "destinationStopId": "metro:12",
    "constraints": {
      "requiredStopIds": [
        "metro:6"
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
    "seed": "campaign-2.0.0-bornova-4-61",
    "templateId": "waypoint_detour",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "metro:11",
    "destinationStopId": "tram:23",
    "constraints": {
      "requiredStopIds": [
        "metro:6"
      ]
    }
  },
  "bornova-5": {
    "mode": "scenario",
    "seed": "campaign-2.0.0-bornova-5-23",
    "templateId": "waypoint_detour",
    "difficulty": "medium",
    "simulatedDisruption": false,
    "startStopId": "metro:10",
    "destinationStopId": "tram:1",
    "constraints": {
      "requiredStopIds": [
        "metro:7"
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
    "seed": "campaign-2.0.0-korfez-2-3",
    "templateId": "waypoint_detour",
    "difficulty": "hard",
    "simulatedDisruption": false,
    "startStopId": "metro:12",
    "destinationStopId": "tram:39",
    "constraints": {
      "requiredStopIds": [
        "metro:7"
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
    "seed": "campaign-2.0.0-korfez-6-0",
    "templateId": "simulated_disruption",
    "difficulty": "hard",
    "simulatedDisruption": true,
    "startStopId": "izban:19",
    "destinationStopId": "tram:5",
    "constraints": {
      "forbiddenStopIds": [
        "izban:34"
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
