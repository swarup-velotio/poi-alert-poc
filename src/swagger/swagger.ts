import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'POI Alert System API',
      version: '1.0.0',
      description: 'API documentation for Person of Interest Alert System POC',
      contact: {
        name: 'API Support'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      }
    ],
    tags: [
      {
        name: 'Health',
        description: 'Health check endpoints'
      },
      {
        name: 'POIs',
        description: 'Person of Interest management'
      }
    ],
    components: {
      schemas: {
        PersonIdentifier: {
          type: 'object',
          properties: {
            personId: {
              type: 'string',
              description: 'Internal person ID',
              example: '12345'
            },
            linkedinUrl: {
              type: 'string',
              format: 'uri',
              description: 'LinkedIn profile URL',
              example: 'https://linkedin.com/in/johndoe'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Email address',
              example: 'john.doe@example.com'
            }
          },
          description: 'At least one identifier must be provided'
        },
        POIConfig: {
          type: 'object',
          properties: {
            frequencyMinutes: {
              type: 'integer',
              minimum: 1,
              description: 'Refresh frequency in minutes',
              example: 60
            },
            channels: {
              type: 'array',
              items: {
                type: 'string',
                enum: ['email', 'slack', 'enrichment']
              },
              description: 'Action channels to trigger on changes',
              example: ['email', 'slack']
            }
          }
        },
        POI: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              description: 'Unique POI identifier'
            },
            identifier: {
              $ref: '#/components/schemas/PersonIdentifier'
            },
            config: {
              $ref: '#/components/schemas/POIConfig'
            },
            lastRefreshAt: {
              type: 'string',
              format: 'date-time',
              nullable: true,
              description: 'Last refresh timestamp'
            },
            nextRefreshAt: {
              type: 'string',
              format: 'date-time',
              description: 'Next scheduled refresh timestamp'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp'
            }
          }
        },
        AddPOIRequest: {
          type: 'object',
          required: ['identifier'],
          properties: {
            identifier: {
              $ref: '#/components/schemas/PersonIdentifier'
            },
            config: {
              $ref: '#/components/schemas/POIConfig'
            }
          }
        },
        UpdatePOIRequest: {
          type: 'object',
          properties: {
            frequencyMinutes: {
              type: 'integer',
              minimum: 1,
              description: 'New refresh frequency in minutes'
            },
            channels: {
              type: 'array',
              items: {
                type: 'string'
              },
              description: 'New action channels'
            }
          }
        },
        ActionResult: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              description: 'Action type',
              example: 'email'
            },
            success: {
              type: 'boolean',
              description: 'Whether action succeeded'
            },
            message: {
              type: 'string',
              description: 'Result message'
            }
          }
        },
        FieldChange: {
          type: 'object',
          properties: {
            field: {
              type: 'string',
              description: 'Name of the changed field',
              example: 'title'
            },
            oldValue: {
              description: 'Previous value (null for first snapshot)',
              example: 'Engineer'
            },
            newValue: {
              description: 'New value',
              example: 'Senior Engineer'
            }
          }
        },
        Delta: {
          type: 'object',
          properties: {
            hasChanges: {
              type: 'boolean',
              description: 'Whether any changes were detected'
            },
            changes: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/FieldChange'
              },
              description: 'List of field changes'
            }
          }
        },
        RefreshResponse: {
          type: 'object',
          properties: {
            poi: {
              $ref: '#/components/schemas/POI'
            },
            actionResults: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/ActionResult'
              }
            },
            delta: {
              $ref: '#/components/schemas/Delta'
            }
          }
        },
        HealthResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            status: {
              type: 'string',
              example: 'healthy'
            },
            timestamp: {
              type: 'string',
              format: 'date-time'
            },
            scheduler: {
              type: 'object',
              properties: {
                running: {
                  type: 'boolean'
                }
              }
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            },
            details: {
              type: 'array',
              items: {
                type: 'object'
              },
              description: 'Validation error details (if applicable)'
            }
          }
        }
      }
    },
    paths: {
      '/api/health': {
        get: {
          tags: ['Health'],
          summary: 'Health check',
          description: 'Check if the service is healthy and get scheduler status',
          responses: {
            '200': {
              description: 'Service is healthy',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/HealthResponse'
                  }
                }
              }
            }
          }
        }
      },
      '/api/pois': {
        get: {
          tags: ['POIs'],
          summary: 'List all POIs',
          description: 'Get a list of all registered POIs with their configurations and metadata',
          responses: {
            '200': {
              description: 'List of POIs',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: {
                        type: 'boolean',
                        example: true
                      },
                      data: {
                        type: 'array',
                        items: {
                          $ref: '#/components/schemas/POI'
                        }
                      },
                      count: {
                        type: 'integer',
                        description: 'Total number of POIs'
                      }
                    }
                  }
                }
              }
            }
          }
        },
        post: {
          tags: ['POIs'],
          summary: 'Add or update a POI (upsert)',
          description:
            'Register a new Person of Interest for monitoring. If a POI with the same identifier already exists, the config will be updated (upsert behavior). At least one identifier (personId, linkedinUrl, or email) must be provided.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/AddPOIRequest'
                },
                examples: {
                  'with-email': {
                    summary: 'With email identifier',
                    value: {
                      identifier: {
                        email: 'john.doe@example.com'
                      },
                      config: {
                        frequencyMinutes: 30,
                        channels: ['email', 'slack']
                      }
                    }
                  },
                  'with-linkedin': {
                    summary: 'With LinkedIn URL',
                    value: {
                      identifier: {
                        linkedinUrl: 'https://linkedin.com/in/johndoe'
                      }
                    }
                  },
                  'with-defaults': {
                    summary: 'Using default config',
                    value: {
                      identifier: {
                        personId: '12345'
                      }
                    }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'POI created or updated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: {
                        type: 'boolean',
                        example: true
                      },
                      data: {
                        $ref: '#/components/schemas/POI'
                      }
                    }
                  }
                }
              }
            },
            '400': {
              description: 'Validation error',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/Error'
                  }
                }
              }
            }
          }
        }
      },
      '/api/pois/{id}': {
        get: {
          tags: ['POIs'],
          summary: 'Get POI by ID',
          description: 'Retrieve details of a specific POI',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'POI unique identifier',
              schema: {
                type: 'string',
                format: 'uuid'
              }
            }
          ],
          responses: {
            '200': {
              description: 'POI details',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: {
                        type: 'boolean',
                        example: true
                      },
                      data: {
                        $ref: '#/components/schemas/POI'
                      }
                    }
                  }
                }
              }
            },
            '404': {
              description: 'POI not found',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/Error'
                  }
                }
              }
            }
          }
        },
        patch: {
          tags: ['POIs'],
          summary: 'Update POI configuration',
          description: 'Update the refresh frequency or channels for a POI. The next refresh time will be recalculated if frequency is changed.',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'POI unique identifier',
              schema: {
                type: 'string',
                format: 'uuid'
              }
            }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/UpdatePOIRequest'
                },
                examples: {
                  'update-frequency': {
                    summary: 'Update refresh frequency',
                    value: {
                      frequencyMinutes: 120
                    }
                  },
                  'update-channels': {
                    summary: 'Update notification channels',
                    value: {
                      channels: ['slack', 'enrichment']
                    }
                  },
                  'update-both': {
                    summary: 'Update both',
                    value: {
                      frequencyMinutes: 60,
                      channels: ['email']
                    }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'POI updated successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: {
                        type: 'boolean',
                        example: true
                      },
                      data: {
                        $ref: '#/components/schemas/POI'
                      }
                    }
                  }
                }
              }
            },
            '400': {
              description: 'Validation error',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/Error'
                  }
                }
              }
            },
            '404': {
              description: 'POI not found',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/Error'
                  }
                }
              }
            }
          }
        },
        delete: {
          tags: ['POIs'],
          summary: 'Delete a POI',
          description:
            'Remove a POI from monitoring. This also deletes all associated snapshots.',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'POI unique identifier',
              schema: {
                type: 'string',
                format: 'uuid'
              }
            }
          ],
          responses: {
            '200': {
              description: 'POI deleted successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: {
                        type: 'boolean',
                        example: true
                      },
                      message: {
                        type: 'string',
                        example: 'POI abc-123 deleted'
                      }
                    }
                  }
                }
              }
            },
            '404': {
              description: 'POI not found',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/Error'
                  }
                }
              }
            }
          }
        }
      },
      '/api/pois/{id}/refresh': {
        post: {
          tags: ['POIs'],
          summary: 'Manually trigger POI refresh',
          description: 'Immediately refresh a POI: fetch current data, detect changes, trigger actions if changes detected, and save new snapshot',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'POI unique identifier',
              schema: {
                type: 'string',
                format: 'uuid'
              }
            }
          ],
          responses: {
            '200': {
              description: 'Refresh completed',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: {
                        type: 'boolean',
                        example: true
                      },
                      data: {
                        $ref: '#/components/schemas/RefreshResponse'
                      }
                    }
                  }
                }
              }
            },
            '404': {
              description: 'POI not found',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/Error'
                  }
                }
              }
            }
          }
        }
      }
    }
  },
  apis: [] // We're using the inline definition above
};

export const swaggerSpec = swaggerJsdoc(options);

