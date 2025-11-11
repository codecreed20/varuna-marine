import { RouteRepository } from '../../../core/ports/RouteRepository';
import { Route, RouteComparison } from '../../../core/domain/Route';
import { getFunctionUrl, getHeaders } from './config';

export class RouteApiRepository implements RouteRepository {
  async getAllRoutes(): Promise<Route[]> {
    const response = await fetch(getFunctionUrl('routes'), {
      headers: getHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch routes: ${response.statusText}`);
    }

    const data = await response.json();
    return data.routes.map(this.mapToRoute);
  }

  async getRouteById(id: string): Promise<Route | null> {
    const routes = await this.getAllRoutes();
    return routes.find(r => r.id === id) || null;
  }

  async setBaseline(routeId: string): Promise<void> {
    const response = await fetch(getFunctionUrl(`routes/${routeId}/baseline`), {
      method: 'POST',
      headers: getHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to set baseline: ${response.statusText}`);
    }
  }

  async getComparison(targetIntensity: number): Promise<RouteComparison[]> {
    const response = await fetch(
      `${getFunctionUrl('routes/comparison')}?target=${targetIntensity}`,
      {
        headers: getHeaders(),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch comparison: ${response.statusText}`);
    }

    const data = await response.json();
    return data.comparisons.map((c: unknown) => this.mapToComparison(c as Record<string, unknown>));
  }

  private mapToRoute(data: Record<string, unknown>): Route {
    return {
      id: data.id as string,
      routeId: data.route_id as string,
      vesselType: data.vessel_type as string,
      fuelType: data.fuel_type as string,
      year: data.year as number,
      ghgIntensity: data.ghg_intensity as number,
      fuelConsumption: data.fuel_consumption as number,
      distance: data.distance as number,
      totalEmissions: data.total_emissions as number,
      isBaseline: data.is_baseline as boolean,
      createdAt: new Date(data.created_at as string),
      updatedAt: new Date(data.updated_at as string),
    };
  }

  private mapToComparison(data: Record<string, unknown>): RouteComparison {
    return {
      baseline: this.mapToRoute(data.baseline as Record<string, unknown>),
      comparison: this.mapToRoute(data.comparison as Record<string, unknown>),
      percentDiff: data.percent_diff as number,
      compliant: data.compliant as boolean,
    };
  }
}
