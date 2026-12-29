// Site-wide facts used by several components. Edit here, and every place that uses them updates.

export const site = {
  name: 'Rachel Jiang',
  title: 'Rachel Jiang portfolio',
  tagline: 'Software engineer in hardware–software integration and semiconductor systems.',
  description:
    'Rachel Jiang is a software engineer in hardware–software integration and semiconductor systems: flight test software, lithography tools, SRAM design and neuromorphic research.',
  email: 'rachelji@andrew.cmu.edu',
  github: 'https://github.com/racheljiang310',
  linkedin: 'https://www.linkedin.com/in/rachel-r-jiang/',
  resume: '/Rachel_Jiang_Resume.pdf',
  headshot: {
    src: '/img/headshot-portrait.jpg',
    alt: 'Rachel Jiang holding a camera at an overlook above the Pittsburgh skyline at dusk',
  },
  facts: ['M.S. ECE, Carnegie Mellon, 2027', 'B.S. CS, UC Santa Barbara', 'Pittsburgh, PA'],
};

/** Sections listed in the top navigation, in order. `id` must match a section's id. */
export const nav = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'research', label: 'Research' },
  { id: 'projects', label: 'Projects' },
  { id: 'photography', label: 'Photography' },
  { id: 'education', label: 'Education' },
  { id: 'contact', label: 'Contact' },
];

/** Key numbers shown in the About section. */
export const stats = [
  { value: '5', label: 'Aerospace internships at SpaceX, Blue Origin and Reliable Robotics' },
  { value: '400+', label: 'Falcon and Starship missions supported by flight-reliability software I built' },
  { value: '2', label: 'Research papers, one on arXiv and one in review at ICASSP' },
  { value: '90%+', label: "RF interference accuracy using a quarter of a baseline network's storage" },
];

export const education = [
  {
    school: 'Carnegie Mellon University',
    degree: 'M.S. Electrical and Computer Engineering · May 2027',
    courses:
      'Digital Integrated Circuit Design, Modern Computer Architecture, Neuromorphic Computer Architecture, Storage Systems, Embedded Real-Time Systems, Reconfigurable Logic',
  },
  {
    school: 'UC Santa Barbara',
    degree: 'B.S. Computer Science · June 2025',
    courses:
      'Operating Systems, Parallel Computing, Compilers, Data Structures and Algorithms, Computer Networks, Digital Logic Design',
  },
];

export const skills = [
  { area: 'Languages', items: 'C++, C, Python, C#, TypeScript, JavaScript, SQL, Bash, Tcl, SystemVerilog, MIPS/x86 assembly' },
  { area: 'Systems', items: 'Linux, FUSE, AWS S3, DynamoDB, CUDA, OpenMP, OpenCV, .NET, Angular, Docker, CI/CD' },
  { area: 'Embedded', items: 'STM32, Teensy, Arduino, CAN, SPI, I2C, UART, SCPI, RTOS, Raspberry Pi, Ultra96' },
  { area: 'EDA', items: 'Cadence Virtuoso, Layout XL, Spectre X/FX, Vitis HLS, SystemVerilog, DRC/LVS, parasitic extraction, PVT analysis, gem5, McPAT' },
  { area: 'Fab', items: 'CMOS, 6T SRAM, DRAM, NAND flash, photolithography, thin-film deposition' },
  { area: 'Lab', items: 'HIL test rigs, oscilloscope, multimeter' },
  { area: 'Tools', items: 'Git, GDB, CMake, automated test (ATE)' },
];
