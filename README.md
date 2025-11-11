# FuelEU Maritime Compliance Platform

A full-stack application for managing maritime emissions compliance according to **Regulation (EU) 2023/1805**. This platform implements compliance balance tracking, banking operations, and pooling arrangements for maritime vessels.

![Platform](https://images.pexels.com/photos/163726/belgium-antwerp-shipping-container-163726.jpeg?auto=compress&cs=tinysrgb&w=1200)

## Overview

The FuelEU Maritime Compliance Platform provides a comprehensive solution for:

- **Route Management**: Track vessel routes with fuel consumption and emissions data
- **Compliance Comparison**: Compare routes against baseline and regulatory targets
- **Banking**: Bank positive compliance balance for future use (Article 20)
- **Pooling**: Create pooling arrangements between vessels (Article 21)

## Architecture

This application follows **Hexagonal Architecture** (Ports & Adapters / Clean Architecture) principles:

```
┌─────────────────────────────────────────────────────────┐
│                      Frontend (React)                    │
├─────────────────────────────────────────────────────────┤
│  Adapters (UI)                                          │
│  ├─ Components (RoutesTab, CompareTab, etc.)           │
│  └─ Infrastructure (API Repositories)                   │
├─────────────────────────────────────────────────────────┤
│  Core                                                   │
│  ├─ Domain (Entities, Value Objects)                   │
│  └─ Ports (Repository Interfaces)                      │
└─────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────┐
│              Backend (Supabase Edge Functions)          │
├─────────────────────────────────────────────────────────┤
│  Edge Functions                                         │
│  ├─ routes (GET, POST)                                 │
│  ├─ compliance (GET /cb, GET /adjusted-cb)            │
│  ├─ banking (GET /records, POST /bank, POST /apply)   │
│  └─ pools (GET, POST, POST /validate)                 │
├─────────────────────────────────────────────────────────┤
│  Database (PostgreSQL via Supabase)                    │
│  ├─ routes                                             │
│  ├─ ship_compliance                                    │
│  ├─ bank_entries                                       │
│  ├─ pools                                              │
│  └─ pool_members                                       │
└─────────────────────────────────────────────────────────┘
```

### Key Architectural Decisions

1. **Separation of Concerns**: Domain logic isolated from infrastructure
2. **Dependency Inversion**: Core depends on abstractions (ports), not implementations
3. **Testability**: Business logic can be tested without framework dependencies
4. **Flexibility**: Easy to swap infrastructure (e.g., different API backend)

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **Lucide React** - Icon library

### Backend
- **Supabase** - Backend-as-a-Service
  - PostgreSQL database
  - Edge Functions (Deno runtime)
  - Row Level Security (RLS)
  - Real-time subscriptions

### DevOps
- **TypeScript** - Type-safe development
- **ESLint** - Code linting
- **Git** - Version control

## Project Structure

```
project/
├── src/
│   ├── core/
│   │   ├── domain/           # Domain entities
│   │   │   ├── Route.ts
│   │   │   ├── ComplianceBalance.ts
│   │   │   ├── Banking.ts
│   │   │   └── Pooling.ts
│   │   └── ports/            # Repository interfaces
│   │       ├── RouteRepository.ts
│   │       ├── ComplianceRepository.ts
│   │       ├── BankingRepository.ts
│   │       └── PoolingRepository.ts
│   ├── adapters/
│   │   ├── ui/
│   │   │   └── components/   # React components
│   │   │       ├── Tabs.tsx
│   │   │       ├── RoutesTab.tsx
│   │   │       ├── CompareTab.tsx
│   │   │       ├── BankingTab.tsx
│   │   │       └── PoolingTab.tsx
│   │   └── infrastructure/
│   │       └── api/          # API client implementations
│   │           ├── config.ts
│   │           ├── RouteApiRepository.ts
│   │           ├── ComplianceApiRepository.ts
│   │           ├── BankingApiRepository.ts
│   │           └── PoolingApiRepository.ts
│   ├── App.tsx               # Main application component
│   ├── main.tsx              # Application entry point
│   └── index.css             # Global styles
├── supabase/
│   └── functions/            # Edge Functions (deployed)
│       ├── routes/
│       ├── compliance/
│       ├── banking/
│       └── pools/
├── AGENT_WORKFLOW.md         # AI agent usage documentation
├── REFLECTION.md             # Reflection on AI development
└── README.md                 # This file
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier sufficient)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**

   The Supabase connection is already configured. Environment variables are available:
   - `VITE_SUPABASE_URL` - Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key

4. **Database Setup**

   The database schema is already created and seeded with sample data:
   - 5 sample routes (R001-R005)
   - Years: 2024-2025
   - Various vessel and fuel types

5. **Edge Functions**

   Four Edge Functions are deployed:
   - `routes` - Route management and comparison
   - `compliance` - Compliance balance calculation
   - `banking` - Banking operations
   - `pools` - Pooling management

### Running the Application

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## Usage Guide

### 1. Routes Tab

**Purpose**: Manage and view all maritime routes

**Features**:
- View all routes in a sortable table
- Filter by vessel type, fuel type, and year
- Set baseline route for comparisons
- Display key metrics: GHG intensity, fuel consumption, distance, emissions

**Actions**:
- Click "Filters" to show/hide filter options
- Click "Set Baseline" to designate a route as baseline

### 2. Compare Tab

**Purpose**: Compare routes against baseline and regulatory target

**Target**: 89.3368 gCO₂e/MJ (2% below 91.16 baseline per 2025 requirements)

**Features**:
- Shows baseline route information
- Compares all other routes against baseline
- Displays percentage difference
- Visual bar chart comparing GHG intensities
- Compliance status (✓ Compliant / ✗ Non-Compliant)

**Formula**:
```
Percent Difference = ((Comparison / Baseline) - 1) × 100
Compliant = Route GHG Intensity ≤ Target
```

### 3. Banking Tab

**Purpose**: Manage compliance balance banking per Article 20

**Features**:
- Load compliance balance for any ship and year
- Bank positive surplus for future use
- Apply banked surplus to deficit years
- Real-time CB updates

**Business Rules**:
- **Bank Surplus**: Only available when CB > 0
- **Apply Banked**: Only available when CB < 0
- FIFO application of banked amounts
- Amount cannot exceed available balance

**Compliance Balance Formula**:
```
Energy in Scope = Fuel Consumption (t) × 41,000 (MJ/t)
CB = (Target Intensity - Actual Intensity) × Energy in Scope
```

### 4. Pooling Tab

**Purpose**: Create pooling arrangements per Article 21

**Features**:
- Add multiple ships to a pool
- Load adjusted CB for each ship
- Validate pool before creation
- Preview CB allocations after pooling
- Real-time total CB calculation

**Pooling Rules**:
1. **Sum of CB ≥ 0**: Total pool CB must be non-negative
2. **Deficit Protection**: Ships with negative CB cannot exit worse
3. **Surplus Protection**: Ships with positive CB cannot exit negative
4. **Greedy Allocation**: Surplus distributed to deficits in order

**Algorithm**:
```
1. Sort members by CB (highest to lowest)
2. For each surplus ship:
   - Transfer surplus to deficit ships
   - Continue until surplus exhausted or all deficits covered
3. Validate final allocations meet rules
```

## API Endpoints

### Routes

- `GET /functions/v1/routes` - Get all routes
- `POST /functions/v1/routes/:routeId/baseline` - Set baseline
- `GET /functions/v1/routes/comparison?target=X` - Get comparisons

### Compliance

- `GET /functions/v1/compliance/cb?shipId=X&year=Y` - Get CB
- `GET /functions/v1/compliance/adjusted-cb?shipId=X&year=Y` - Get adjusted CB

### Banking

- `GET /functions/v1/banking/records?shipId=X&year=Y` - Get bank entries
- `POST /functions/v1/banking/bank` - Bank surplus
  ```json
  { "ship_id": "R001", "year": 2024, "amount": 1000 }
  ```
- `POST /functions/v1/banking/apply` - Apply banked
  ```json
  { "ship_id": "R001", "year": 2025, "amount": 500 }
  ```

### Pools

- `GET /functions/v1/pools?year=Y` - Get pools
- `POST /functions/v1/pools/validate` - Validate pool
  ```json
  {
    "year": 2025,
    "members": [
      { "shipId": "R001", "cbBefore": 1000 },
      { "shipId": "R002", "cbBefore": -500 }
    ]
  }
  ```
- `POST /functions/v1/pools` - Create pool (same body as validate)

## Database Schema

### routes
- Route information with GHG intensity, fuel consumption, emissions
- One baseline route per year group

### ship_compliance
- Computed compliance balance records
- Target vs actual intensity comparison
- Energy in scope calculations

### bank_entries
- Banked surplus amounts
- Applied and remaining amounts
- FIFO tracking

### pools
- Pool registry with before/after totals
- Creation timestamps

### pool_members
- Individual ship participation in pools
- CB allocations before and after pooling

## Testing

### Manual Testing

1. **Routes Tab**
   - Verify all 5 sample routes display
   - Test filters (vessel type, fuel type, year)
   - Set R001 as baseline

2. **Compare Tab**
   - Confirm baseline comparison loads
   - Check percentage calculations
   - Verify compliant/non-compliant indicators

3. **Banking Tab**
   - Load CB for R001, 2024
   - Bank some surplus (if positive)
   - Load CB for another year
   - Apply banked amount (if negative)

4. **Pooling Tab**
   - Add R001 and R002 as members
   - Load their CBs
   - Validate pool
   - Create pool if valid

### Build Test

```bash
npm run build
```

Verifies TypeScript compilation and production build succeeds.

### Type Check

```bash
npm run typecheck
```

Runs TypeScript compiler in check mode.

## Compliance with FuelEU Maritime Regulation

This platform implements key provisions of **Regulation (EU) 2023/1805**:

### Article 4 - GHG Intensity Targets
- Target intensity calculation for 2025: 89.3368 gCO₂e/MJ
- Progressive reduction targets based on regulatory schedule

### Article 9 - Compliance Balance
- Formula: CB = (Target - Actual) × Energy in Scope
- Energy conversion: 41,000 MJ per tonne
- Positive CB = surplus, negative CB = deficit

### Article 20 - Banking
- Banking of positive CB for future use
- FIFO application of banked amounts
- No time limit on banked surplus

### Article 21 - Pooling
- Voluntary pooling between ships
- Sum of CBs must be non-negative
- Protection rules for deficit and surplus ships
- Greedy allocation algorithm for distribution

## Development Notes

### Code Quality Standards

- **TypeScript Strict Mode**: Enabled
- **ESLint**: Configured with recommended rules
- **No `any` Types**: Full type coverage
- **Error Handling**: Try-catch on all async operations
- **Loading States**: UI feedback during operations

### Design Principles

- **Responsive Design**: Works on mobile, tablet, desktop
- **Accessible**: Semantic HTML, keyboard navigation
- **Performance**: Optimized renders, minimal re-renders
- **User Feedback**: Clear error messages and success indicators

### Security Considerations

- **Row Level Security**: Enabled on all tables
- **JWT Authentication**: Required for all Edge Functions
- **Input Validation**: Frontend and backend validation
- **CORS**: Properly configured for Supabase client

## Troubleshooting

### Issue: Routes not loading

**Solution**: Verify Supabase connection and Edge Functions are deployed

### Issue: Banking operations fail

**Solution**: Ensure CB exists for ship/year (load from Compliance tab first)

### Issue: Pool creation fails

**Solution**: Check validation errors, ensure total CB ≥ 0

### Issue: Build errors

**Solution**: Run `npm install` to ensure all dependencies are installed

## Future Enhancements

### Phase 2 (Suggested)
- [ ] User authentication with Supabase Auth
- [ ] Multi-user support with role-based access
- [ ] Historical CB tracking and trends
- [ ] Export reports to PDF/Excel
- [ ] Real-time notifications
- [ ] Advanced charting (line graphs, area charts)

### Phase 3 (Suggested)
- [ ] Predictive analytics using historical data
- [ ] Automated compliance recommendations
- [ ] Integration with vessel tracking systems
- [ ] Mobile application (React Native)
- [ ] Audit trail and compliance history

## References

- **FuelEU Maritime Regulation**: Regulation (EU) 2023/1805
- **Annex IV**: GHG emission factors and calculation methodologies
- **Articles 20-21**: Banking and pooling provisions (pp. 104-107)

## License

This is a demonstration project for the FuelEU Maritime full-stack developer assignment.

## Support

For questions or issues, please contact the development team or refer to the AGENT_WORKFLOW.md for implementation details.

---

**Built with AI**: This project was developed using Claude Code (Anthropic) as documented in AGENT_WORKFLOW.md and REFLECTION.md.
