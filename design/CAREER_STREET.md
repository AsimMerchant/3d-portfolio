# Career Street

## Experience thesis

The portfolio is a compact, explorable street. Asim walks through a sequence of complete buildings, each representing one employer and a distinct stage of his engineering career. The street opens into the MRP garden: an outdoor, growing space for independent work and future possibilities.

The visitor is inside the story. Movement is the primary interaction; scrolling is not the animation engine.

## World plan

The street runs from a small arrival plaza toward an open garden visible on the horizon. Buildings alternate across the street so the silhouette changes as the player advances, while the garden remains a persistent destination.

```text
                         MRP GARDEN
                    open horizon / project
                              ^
                              |
       Altimetrik             |       Bounteous x Accolite
       adaptive studio        |       active manufacturing hall
                              |
       Siemens                |       Landis+Gyr
       interlocking hall      |       time-and-radio observatory
                              |
                  Collabera / Xilinx
                  programmable workshop
                              |
                       ARRIVAL PLAZA
```

The diagram describes narrative order, not exact scale. The final street should preserve the approved concept frame's human-scale perspective and clear view toward the garden.

## Destinations

### 01 — Collabera / Xilinx: Programmable Workshop

- Career meaning: foundations, learning, embedded constraints and teaching complex systems clearly.
- Exterior: a broad modular building whose stone and ceramic facade reveals a precise dark structural grid.
- Interior: a generous working lab rather than an empty hall, classroom or museum. It contains five authored, explorable areas:
  1. **Boot lab:** a Zynq/MPSoC bench makes the sequence from FSBL and platform firmware into Linux visible and inspectable.
  2. **Peripheral bench:** I²C, SPI and UART connections can be traced between a board, instruments and physical outputs.
  3. **Power-management installation:** processor cores and PMU-controlled power domains react as the visitor changes operating state.
  4. **RTOS coordination rig:** producer/consumer work moves through a bounded queue so FreeRTOS scheduling becomes legible through behavior.
  5. **Automation bay:** a small rack and workstation represent unattended VM creation, Xilinx toolchains, builders and lab automation scripts.
- Documentation surfaces and prepared workstations communicate that this role included building labs that taught engineers how to use the systems—not merely operating the hardware.
- Every area provides one meaningful interaction and one concise block of verified HTML evidence. Tables or benches exist only when they support one of these interactions.
- Primary evidence: ARM SoCs, Linux boot/configuration, peripherals, PMU/FSBL, FreeRTOS and automation.

#### Production equipment pass

The current geometric markers are interaction-layout placeholders, not final props. Replace them as follows:

1. **Boot lab:** a recognizable development board, serial terminal, boot-status display and connected cables. Starting the rig advances an illuminated path through FSBL, platform firmware and Linux rather than stacking abstract slabs.
2. **Peripheral bench:** one central SoC board visibly wired to an OLED/sensor over I²C, flash/device over SPI and serial console over UART. Selecting a protocol animates traffic along its own cable and updates the relevant output.
3. **Power installation:** a readable SoC floor plan with labeled processor and peripheral power domains. Operating-state controls visibly gate domains and reroute illuminated power rails.
4. **RTOS rig:** two recognizable worker stations produce and consume physical job tokens through a transparent bounded queue. The visitor can increase producer rate until the queue fills and backpressure becomes visible; the current row of discs is removed.
5. **Automation bay:** a compact server rack, builder workstation and deployment display. Starting a job shows VM provisioning, toolchain installation, build and lab execution as a spatial pipeline.

The exterior uses third-person navigation. Crossing a building threshold transitions to first-person exploration so equipment can be read and operated at human scale. Solid architecture and equipment have collision volumes; decorative cables and indicators do not.

### 02 — Siemens: Interlocking Hall

- Career meaning: safe state transitions and software whose correctness has physical consequences.
- Exterior: a monumental civic building influenced by railway architecture, without becoming a literal station replica.
- Interior: paths, gates and signals form one legible interlocking installation. The visitor changes a permitted route and watches the rest of the system protect it.
- Primary evidence: railway interlocking, ST-IEC 61131, ADA/C++, and the Python conversion/validation tool.

### 03 — Landis+Gyr: Time-and-Radio Observatory

- Career meaning: synchronization, drift, communication and power as a finite resource.
- Exterior: the street's vertical landmark, combining an observatory silhouette with restrained radio infrastructure.
- Interior: a central timing chamber surrounded by two distant-node views. Temperature, drift and synchronization become visible through light and motion.
- Primary evidence: Wi-SUN MAC timing, RTC/crystal drift compensation, endpoint power analysis and calculated battery-life improvement from 11 to 20 years.

### 04 — Altimetrik: Adaptive Studio

- Career meaning: a short but varied transition across client and internal engineering work.
- Exterior: the smallest complete building, assembled from adaptable bays and bridging the embedded and application eras.
- Interior: a compact project studio where surfaces reconfigure between C, C++ and FreeRTOS assignments.
- Primary evidence: varied external-client and internal-team engineering tasks.

### 05 — Bounteous x Accolite: Active Manufacturing Hall

- Career meaning: software operating at system scale and communicating with production machinery.
- Exterior: a contemporary industrial building with warm visible activity behind large framed openings.
- Interior: a clean production overlook where physical machinery and a restrained Java/React information layer remain visibly connected.
- Primary evidence: corrugated-box manufacturing software, production visibility, inventory and minimising downtime.

### MRP Garden: Open Work

- Career meaning: independent invention, ownership and possibilities that are still growing.
- Landscape: the street's hard architectural boundaries dissolve into vegetation, water, warm light and branching paths.
- Interaction: creating a receipt plants the first marker; printing, scanning, discovery and reconciliation progressively connect areas of the garden.
- Primary evidence: Kotlin/Compose, Room, UUID/QR identity, Bluetooth ESC/POS, CameraX/ML Kit, mDNS/NSD, TCP/JSON synchronization, conflict handling and audit/reporting.

## Movement and camera

- Desktop: arrow keys and WASD move; mouse/pointer gently influences camera look.
- Mobile: tap-to-walk as the primary control, with an optional thumb control only while touching the world.
- Camera: third-person, slightly elevated and behind the character; physically damped acceleration, rotation and framing.
- Building approach: the camera subtly lowers and frames the entrance.
- Entry: crossing the threshold triggers one continuous authored camera move; no scroll scrubbing and no abrupt cut.
- Interior: movement remains available, but the camera composes evidence installations when approached.
- Exit: the doorway always remains visually discoverable.
- Fast travel: a restrained street directory allows immediate access to every destination.

## Contact wayfinding

GitHub, LinkedIn and email exist as environmental wayfinding rather than footer icons or advertising hoardings.

- Street corners use pedestrian direction signs and traditional street-name blades that point toward three small exits from the world.
- The first line names the destination; a smaller secondary plate carries the verified handle.
- Signs remain part of the physical 3D scene. When the player approaches, an anchored HTML label makes the exact address crisp, accessible and selectable.
- Pressing Enter/clicking/tapping follows the destination. External profiles open in a new tab; email uses a `mailto:` link.
- Sign placement rewards turning and looking around, but the three links also remain available in the semantic contact section.

Proposed sign language:

```text
SOURCE / GITHUB  ↗     @AsimMerchant
NETWORK / LINKEDIN  ←  /in/asimmerchant
WRITE TO ASIM  →       asimthatsme@gmail.com
```

The signs should use the world's restrained civic wayfinding system: dark enamel or oxidized metal, warm light, concise uppercase typography and no social-media logo wall.

## Usability contract

- Exploration is never required to access the résumé, contact information or project evidence.
- The approved semantic portfolio remains available below the world and provides the reduced-motion/no-WebGL experience.
- Each destination must be reachable in seconds, not minutes.
- No collectibles, scores, quests or game HUD.
- Building names appear through designed environmental signage and accessible HTML, not text baked into 3D textures.

## Art-direction contract

- Preserve the approved frame's human scale, tactile architecture, warm interior light and open garden horizon.
- Evolve the architecture away from historical steampunk toward timeless contemporary industrial craft.
- Use warm stone, charcoal metal, ceramic, glass, oxidized copper and restrained amber light.
- Give every employer a distinct silhouette; do not distinguish buildings by logos alone.
- Avoid toy-like low-poly styling, isometric presentation, cyberpunk neon, decorative particles, fake circuit-board cities and objects displayed on plinths.

## Prototype boundary

The first interactive prototype contains only:

1. The arrival plaza and full street shell.
2. A controllable character with production-intent movement and camera damping.
3. The Collabera / Xilinx exterior and one enterable interior hall.
4. The garden vista as a visible but initially non-enterable destination.
5. A fast-travel directory and semantic HTML fallback.

No other interiors are built until movement, scale, camera and doorway transitions feel professional.
