# Design System Strategy: The Digital Kineticist

## 1. Overview & Creative North Star
The Creative North Star for this design system is **"The Kinetic Terminal."** 

We are moving beyond the cliché "hacker" aesthetic of scrolling green text on black. Instead, we are crafting a high-end, editorial interpretation of a command-line interface. This system treats code as art and data as a physical material. By utilizing a strictly monospace environment with ultra-sharp geometry (0px border-radius), we create an atmosphere of precision and uncompromising technical authority. 

The "Kinetic" aspect comes from depth and light. We break the flat terminal mold by using "tonal nesting"—stacking various shades of near-black to create a tactile, multi-layered dashboard. The layout should feel intentional and asymmetric, favoring purposeful white space over crowded grids.

## 2. Colors: The Luminescent Void

This palette is built on the tension between the absolute dark of the `background` and the radioactive energy of `primary` (#39FF14 equivalent).

### Surface Hierarchy & Nesting
To achieve a premium feel without "boxy" outlines, we use a stacking logic:
*   **Base Level:** `surface` (#0d0f0c) – The infinite void.
*   **Secondary Sections:** `surface_container_low` (#121411) – For subtle sidebars or background grouping.
*   **Actionable Elements:** `surface_container_high` (#1e201d) – For cards or panels that need to "hover" above the base.

### The "No-Line" Rule
Traditional 1px solid borders are strictly prohibited for sectioning large layout areas. Boundaries must be defined by the transition from `surface` to `surface_container`. Lines should only exist as "Data Threads"—ultra-thin visual accents using `primary` with a glow, never as structural containment for the whole screen.

### The "Glass & Glow" Rule
For floating utility panels, use a semi-transparent `surface_variant` with a `backdrop-blur` of 12px. To provide "soul" to the primary green, do not use flat fills. Main CTAs should utilize a subtle linear gradient from `primary` (#8eff71) to `primary_container` (#2ff801) to simulate the phosphor glow of an old CRT monitor.

## 3. Typography: Monospaced Authority

We utilize **Space Grotesk** (interpreted here via monospace metrics) to maintain a technical "hacker" soul while ensuring editorial readability. 

*   **Display (Large/Medium):** Reserved for data visualization headers or "system status" callouts. These should be tracked out (letter-spacing: 0.05em) to feel architectural.
*   **Headline/Title:** Used for navigation and module titles. Always uppercase to reinforce the "terminal command" feel.
*   **Body:** Designed for high-density data. The use of monospace ensures that columns of text align perfectly, creating a natural grid without the need for visible lines.
*   **Labels:** The "Meta-Data." Use `on_surface_variant` (#aaaba7) for secondary information, ensuring the `primary` green only highlights what is critical.

## 4. Elevation & Depth: Tonal Layering

In this system, depth is not simulated with shadows, but with **Luminance and Light Pollution.**

*   **The Layering Principle:** Instead of a drop shadow, a "raised" card is simply a shift from `surface_container_low` to `surface_container_highest`. The contrast provides the lift.
*   **Ambient Glows:** When a component is "Active," it emits light. Use a CSS `drop-shadow` or `box-shadow` with the `primary` color at 15% opacity and a 20px blur. This mimics the "bloom" effect of high-intensity neon against a dark background.
*   **The Ghost Border Fallback:** If a separation is required for accessibility, use a "Ghost Border": 1px solid `outline_variant` at 20% opacity. It should be felt, not seen.
*   **Glassmorphism:** Use `surface_container` colors at 80% opacity with `backdrop-filter: blur(10px)` for overlays and dropdowns. This keeps the "terminal" from feeling claustrophobic.

## 5. Components

### Buttons
*   **Primary:** Solid `primary` background. Text in `on_primary`. No rounded corners (0px). On hover, add a 10px `primary` outer glow.
*   **Secondary:** Ghost style. 1px `primary` border (Ghost Border rule applies: 40% opacity). Text in `primary`.
*   **Tertiary:** Text-only in `primary`. Underlined with a 1px dash on hover.

### Input Fields
*   **State:** Background is `surface_container_lowest`. Bottom-only border (1px) using `outline`. 
*   **Active:** Border changes to `primary` with a subtle 2px glow. The cursor should be a solid `primary` block, blinking to mimic a command line.

### Cards & Lists
*   **Rule:** Forbid divider lines.
*   **Strategy:** Use `surface_container_high` for card backgrounds. Separate list items with 12px of vertical `surface` space. This "negative space" separation feels more modern and less cluttered than a lined list.

### Additional: "The Status Bar"
A persistent 24px tall bar at the very top or bottom of the screen using `surface_container_highest`. It contains "system telemetry" (Time, Latency, FPS) in `label-sm` typography. This anchors the "hacker tool" aesthetic.

## 6. Do's and Don'ts

### Do
*   **Do** embrace asymmetry. Place data modules in a staggered layout to feel like a custom-configured workspace.
*   **Do** use `primary` sparingly. It is a "laser pointer"—if everything is green, nothing is important.
*   **Do** use "Data Scaffolding." Use very faint grid-dot patterns in the `background` to provide a sense of scale.

### Don't
*   **Don't** use border-radius. Every corner must be a sharp 90-degree angle to maintain the technical edge.
*   **Don't** use standard "Grey" for text. Use the `on_surface_variant` (#aaaba7) which is slightly tinted to maintain the color harmony.
*   **Don't** use heavy drop shadows. They look "consumer-web." We want "industrial-tool." Use tonal shifts instead.