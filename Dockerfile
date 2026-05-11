FROM node:22-alpine

WORKDIR /app

# Copy all application files
COPY . .

# Install dependencies (requires package.json)
RUN npm install --production

# Create data directory
RUN mkdir -p data

# Start bot
CMD ["node", "index.js"]
