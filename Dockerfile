FROM node:22-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy application files
COPY src ./src
COPY .env .env

# Create data directory
RUN mkdir -p data

# Expose port
EXPOSE 3000

# Start bot
CMD ["npm", "start"]
