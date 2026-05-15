# Smart Hospital Queue Management and Doctor Allocation System using Cloud Services

## Project Overview

Smart Hospital Queue Management and Doctor Allocation System is a cloud-based web application designed to manage patient registration, token generation, doctor allocation, and patient queue tracking.

The project allows patients to enter their details, generate a token, and view their queue status. The backend is connected with AWS cloud services to store and retrieve patient request data.

This project demonstrates the integration of a static frontend website with AWS cloud services such as Amazon S3, API Gateway, AWS Lambda, and Amazon DynamoDB.

---

## Features

- Patient registration
- Token generation
- Live queue display
- Doctor allocation
- Patient status tracking
- Doctor panel
- Patient history
- Cloud-based data storage
- Serverless backend using AWS Lambda
- API communication using API Gateway
- Static website hosting using Amazon S3

---

## Technologies Used

### Frontend
- HTML
- CSS
- JavaScript

### Cloud Services
- Amazon S3
- Amazon API Gateway
- AWS Lambda
- Amazon DynamoDB
- AWS IAM
- Amazon CloudWatch

---

## AWS Services Used

### 1. Amazon S3
Amazon S3 is used to host the frontend static website.  
The HTML, CSS, and JavaScript files are uploaded into an S3 bucket and accessed using the S3 static website endpoint.

### 2. Amazon API Gateway
API Gateway is used to create REST/HTTP API endpoints.  
It acts as a bridge between the frontend application and AWS Lambda.

### 3. AWS Lambda
AWS Lambda is used as the backend service.  
It handles patient data operations such as adding new patient requests, fetching patient records, and updating patient status.

### 4. Amazon DynamoDB
DynamoDB is used as the database for storing patient request details.  
The table stores patient name, age, problem, doctor name, status, request ID, and created time.

### 5. AWS IAM
IAM roles and permissions are used to allow Lambda to access DynamoDB securely.

### 6. Amazon CloudWatch
CloudWatch is used to monitor Lambda execution logs and debug backend errors.

---

## System Architecture

The project follows a serverless cloud architecture.


<img width="1415" height="423" alt="image" src="https://github.com/user-attachments/assets/f9c7eddb-e2e2-4d3e-8baf-ec989f8da670" />

