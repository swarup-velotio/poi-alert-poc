import { PersonIdentifier } from '../types';
import { logger } from '../utils/logger';

/**
 * Stub service to fetch person data
 * In production, this would integrate with actual data sources
 */
export class DataFetchService {
  /**
   * Fetch current data for a person
   * STUB: Returns mock data that changes randomly to simulate real changes
   */
  async fetchPersonData(identifier: PersonIdentifier): Promise<Record<string, any>> {
    logger.debug('Fetching person data', { identifier });

    // STUB: Simulate API call delay
    await this.delay(100);

    // STUB: Return mock data
    // In production, this would call LinkedIn API, internal DB, etc.
    const mockData = {
      name: this.getMockName(identifier),
      title: this.getMockTitle(),
      company: this.getMockCompany(),
      location: 'San Francisco, CA',
      lastUpdated: new Date().toISOString(),
      // Simulate random changes
      profileViews: Math.floor(Math.random() * 1000),
      connections: 500 + Math.floor(Math.random() * 100)
    };

    return mockData;
  }

  private getMockName(identifier: PersonIdentifier): string {
    if (identifier.email) {
      return identifier.email.split('@')[0];
    }
    if (identifier.linkedinUrl) {
      return identifier.linkedinUrl.split('/').pop() || 'Unknown';
    }
    return identifier.personId || 'Unknown';
  }

  private getMockTitle(): string {
    const titles = [
      'Software Engineer',
      'Senior Engineer',
      'Engineering Manager',
      'Product Manager',
      'Designer'
    ];
    return titles[Math.floor(Math.random() * titles.length)];
  }

  private getMockCompany(): string {
    const companies = ['TechCorp', 'StartupXYZ', 'BigCompany', 'Innovation Labs'];
    return companies[Math.floor(Math.random() * companies.length)];
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

