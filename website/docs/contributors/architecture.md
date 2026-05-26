---
sidebar_position: 11
---

# Architecture

Diagram flows **top to bottom** so it fits portrait paper (A4). Main request path is the centre column; identity and feeds sit at the bottom.

```mermaid
flowchart TB
    subgraph Browser["Untrusted zone — user device"]
        UA["User browser<br/>(Railway UI)"]
    end

    subgraph Consumer["Red Cross Application platform"]
        BFF["Railway server<br/>(Next.js in container)"]
    end

    subgraph Edge["Red Cross Integration platform"]
        direction TB
        APIM["Azure API Management<br/>(APIM)"]
        API["Integration API<br/>(validate access groups and query)"]
        PG[("Operational data store<br/>(Azure PostgreSQL)")]
        OUT["Outbound writer<br/>(worker — no inbound surface,<br/>only component that can<br/>write to CRM/FO)"]
    end

    subgraph Backend["Microsoft cloud"]
        direction TB
        DV["CRM<br/>(member / giving /<br/>reference)"]
        FO["F&amp;O<br/>(payment accounting)"]
        IN["Inbound replicator<br/>(subscribes to backend events,<br/>updates Postgres)"]
    end

    subgraph IdP["Identity zone — Okta & group feeds"]
        direction TB
        OKTA["Okta tenant<br/>(IdP + group source)"]
        VISMA["Visma Bluegarden<br/>(HR — employees)"]
        SNOW["ServiceNow<br/>(IKT-portalen orders)"]
        CRM_FEED["Dataverse<br/>(CRM — volunteers)"]
    end

    UA -- "session cookie<br/>(HTTPS)" --> BFF
    BFF -- "subscription key<br/>+ bearer JWT<br/>(HTTPS)" --> APIM
    APIM -- "validated request<br/>+ JWT" --> API
    API -- "Updates<br/>(Read and Write)" --> PG
    PG -- "Trigger on change" --> OUT
    OUT -- "service principal<br/>(write-only)" --> DV
    OUT -- "service principal<br/>(write-only)" --> FO
    DV -- "plugin / business event<br/>(change capture)" --> IN
    FO -- "business event<br/>(change capture)" --> IN
    IN -- "applies changes" --> PG

    BFF -. "OIDC auth-code<br/>(PKCE)" .-> OKTA
    API -. "JWKS / signing keys" .-> OKTA

    VISMA -- "HR profile sync" --> OKTA
    SNOW -- "order-driven<br/>group changes" --> OKTA
    CRM_FEED -- "volunteer group<br/>sync (one-way)" --> OKTA

    classDef trusted fill:#e8f5e9,stroke:#2e7d32;
    classDef edge fill:#e3f2fd,stroke:#1565c0;
    classDef untrusted fill:#ffebee,stroke:#c62828;
    classDef idp fill:#fff3e0,stroke:#ef6c00;
    classDef backend fill:#f3e5f5,stroke:#6a1b9a;
    classDef feeds fill:#eceff1,stroke:#455a64;

    class API,PG,OUT trusted;
    class APIM edge;
    class UA,BFF untrusted;
    class OKTA idp;
    class DV,FO,IN backend;
    class VISMA,SNOW,CRM_FEED feeds;
```
