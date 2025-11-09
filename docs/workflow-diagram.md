# Eco-Commerce Project Workflow Diagram

## System Architecture
```mermaid
graph TB
    subgraph Client[Client - React Application]
        UI[User Interface]
        Redux[State Management]
        Routes[React Router]
    end

    subgraph Server[Server - Node.js + Express]
        API[API Layer]
        Auth[Authentication]
        Controllers[Controllers]
        Models[Database Models]
    end

    subgraph Database[MongoDB Database]
        Users[(Users Collection)]
        Products[(Products Collection)]
        Orders[(Orders Collection)]
        Notifications[(Notifications Collection)]
    end

    UI --> Redux
    Redux --> Routes
    Routes --> API
    API --> Auth
    Auth --> Controllers
    Controllers --> Models
    Models --> Database
```

## User Authentication Flow
```mermaid
sequenceDiagram
    participant U as User
    participant C as Client
    participant A as Auth Middleware
    participant S as Server
    participant DB as MongoDB

    U->>C: Enter Credentials
    C->>S: POST /api/users/login
    S->>A: Validate Request
    A->>DB: Check Credentials
    DB-->>A: User Data
    A->>S: Generate JWT
    S-->>C: Return Token
    C->>C: Store Token
```

## Product Management Flow
```mermaid
sequenceDiagram
    participant S as Seller
    participant C as Client
    participant AM as Auth Middleware
    participant PM as Product Management
    participant ES as Eco Score Calculator
    participant DB as MongoDB

    S->>C: Create Product
    C->>AM: POST /api/products
    AM->>PM: Validate Token
    PM->>ES: Calculate Eco Score
    ES->>PM: Return Score
    PM->>DB: Save Product
    DB-->>C: Return Product Data
```

## Order Processing Flow
```mermaid
sequenceDiagram
    participant U as User
    participant C as Client
    participant A as Auth Middleware
    participant O as Order Service
    participant P as Product Service
    participant N as Notification Service
    participant DB as MongoDB

    U->>C: Place Order
    C->>A: POST /api/orders
    A->>O: Create Order
    O->>P: Check Stock
    P-->>O: Stock Confirmed
    O->>DB: Save Order
    O->>N: Send Notification
    N->>DB: Save Notification
    DB-->>C: Order Confirmation
```

## Eco Score Calculation Flow
```mermaid
flowchart TB
    start[Product Creation] --> input[Input Eco Factors]
    input --> calc[Calculate Score]
    calc --> factors{Check Factors}
    factors --> |Material| m1[Score Material]
    factors --> |Energy| m2[Score Energy]
    factors --> |Packaging| m3[Score Packaging]
    factors --> |Transport| m4[Score Transport]
    factors --> |Waste| m5[Score Waste]
    m1 --> total[Calculate Total]
    m2 --> total
    m3 --> total
    m4 --> total
    m5 --> total
    total --> save[Save Product]
    save --> end[End]
```