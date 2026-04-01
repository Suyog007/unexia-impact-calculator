---
name: simulate
description: Test the impact simulation API for a project
---

# Test Simulation API

When invoked, do the following:

1. If a project ID is provided as argument, use it. Otherwise, list projects first:
   - Run: `curl http://localhost:3000/api/projects` to see available projects
   - Ask user which project to simulate

2. Run the simulation API:
   ```bash
   curl -X POST http://localhost:3000/api/simulation/{project-id}/simulate
   ```

3. Parse and display results:
   - Total HLY gained
   - Dollar value of impact
   - Cost per HLY
   - Cost-effectiveness verdict
   - AI estimation confidence levels
   - Any fields flagged for review

4. If the simulation fails, show the error and suggest fixes.
