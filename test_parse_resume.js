const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env.local') });

const { parseResumeText } = require('./lib/ai/client');

const dummyResume = `
OM BHALLA
Email: ombhalla29@gmail.com
Phone: +91-7651971774

PROFESSIONAL SUMMARY
Experienced Software Engineer with a demonstrated history of working in the information technology and services industry. Skilled in React, Node.js, Next.js, and Python.

WORK EXPERIENCE
Software Engineer
Google
2024 - Present
- Designed and built scalable web applications using Next.js.
- Developed backend microservices using Node.js and Express.

EDUCATION
B.Tech in Computer Science and Engineering
Indian Institute of Technology (IIT)
2020 - 2024

CERTIFICATIONS
AWS Certified Solutions Architect – Associate (2024)
`;

console.log('Testing parseResumeText with dummy resume text...');
parseResumeText(dummyResume)
  .then(res => {
    console.log('\n--- PARSED RESULTS ---');
    console.log(JSON.stringify(res, null, 2));
  })
  .catch(err => {
    console.error('parseResumeText failed:', err);
  });
