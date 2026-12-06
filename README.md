# IEEE 754 Single-Precision Floating-Point Machine

A web-based application that simulates a **Decimal 32-bit Floating-Point Machine** operating under the IEEE 754 standard. The system provides a graphical user interface (GUI) for converting decimal numbers to IEEE 754 format, demonstrating four different rounding methodologies, and performing arithmetic operations (subtraction and division) with a complete step-by-step hardware-level breakdown.

## System Specifications

| Parameter | Value | Notes |
|-----------|-------|-------|
| **Application Platform** | Web-based (GUI) | Runs in any modern browser |
| **Precision** | 32-bit Single Precision | IEEE 754 Standard |
| **Bias** | 127 | Standard for 32-bit |
| **Exponent Bits** | 8 bits | Allows representation of \(10^{\pm38}\) |
| **Mantissa Bits** | 23 bits | Plus 1 hidden bit (24 effective) |
| **Supported Input Formats** | Decimal, Binary, Hexadecimal | For arithmetic and rounding modules |
| **Special Cases Supported** | +0, -0, +Inf, -Inf, NaN | Handled via custom ALU logic |
| **Rounding Modes** | 4 Methods | Chopping, Round-up, Round-down, Ties-to-Even |
| **Arithmetic Ops** | Subtraction, Division | Step-by-step solution displayed |

## Live Deployment

## Video Walkthrough

## 💻 Tech Stack
*   **HTML:** For the GUI structure and tabbed interface.
*   **CSS:** For styling and responsive layout.
*   **JavaScript (ES6 Modules):** For the core IEEE 754 mathematical engine. Custom bitwise logic was written to simulate the hardware ALU (Arithmetic Logic Unit) for accurate step-by-step outputs without relying solely on built-in language math functions.

### IEEE 754 Architecture

For a 32-bit floating-point number, the bit allocation is as follows:
[ 1 bit Sign ] [ 8 bits Exponent ] [ 23 bits Mantissa ]
The value is calculated as:
\[
Value = (-1)^{Sign} \times 2^{(Exponent - 127)} \times (1.Mantissa)
\]

---

## Machine Configuration

The default configuration used for analysis and testing:

| Setting | Default Value |
|---------|---------------|
| Precision | 32-bit (Single) |
| Default Exponent Bias | 127 |
| Mantissa Precision | 23 bits |
| Target Digits (Rounding) | Configurable (1 to 23 bits) |

---

## How to Run



## 📂 Repository Structure
```text
├── index.html          # Main GUI and layout
├── style.css           # Styling for the application
├── README.md           # Project documentation
└── js/
    ├── main.js         # UI event listeners and DOM manipulation
    ├── rounding.js     # Custom logic for all 4 rounding methods
    └── arithmetic.js   # Custom logic for subtraction and division
