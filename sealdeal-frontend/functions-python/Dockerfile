# Use Python 3.11 as base image
FROM python:3.11-slim

# Install system dependencies including Tesseract
RUN apt-get update && apt-get install -y \
    tesseract-ocr \
    libtesseract-dev \
    libleptonica-dev \
    poppler-utils \
    build-essential \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements and install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy your code into the container
COPY . .

# Set the Cloud Function entrypoint
ENV FUNCTION_TARGET=process_document
ENV FUNCTION_SIGNATURE_TYPE=http
ENV PORT=8080

# Start the Cloud Functions Framework
CMD ["functions-framework", "--target", "process_document", "--port", "8080"]
