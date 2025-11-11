import { Route, RouteComparison } from '../domain/Route';

export interface RouteRepository {
  getAllRoutes(): Promise<Route[]>;
  getRouteById(id: string): Promise<Route | null>;
  setBaseline(routeId: string): Promise<void>;
  getComparison(targetIntensity: number): Promise<RouteComparison[]>;
}
