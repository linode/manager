import { Tabs } from '@akamai/cds-components/react';
import { CircleProgress } from '@linode/ui';
import React from 'react';

import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import { useObjectStorageSelection } from 'src/features/ObjectStorage/ObjectStorageContext';
import { useFlags } from 'src/hooks/useFlags';

import { ErrorState } from '../shared/components/ErrorState/ErrorState';
import { Link } from '../shared/components/Link/Link';
import { Tab } from '../shared/components/Tab/Tab';
import { useIsInfrequentAccessStorageSupported } from '../shared/hooks/useIsInfrequentAccessStorageSupported';
import { EndpointSummaryFilters } from './EndpointSummaryFilters';
import { IAEndpointSummaryTable } from './IAEndpointSummaryTable/IAEndpointSummaryTable';
import { StandardEndpointSummaryTable } from './StandardEndpointSummaryTable/StandardEndpointSummaryTable';

export const EndpointSummaryPanel = () => {
  const { objectStorageSummaryPageLinks } = useFlags();
  const {
    isInfrequentAccessStorageSupported,
    isLoading: isIAStorageSupportedLoading,
    errors: iaStorageSupportCheckErrors,
  } = useIsInfrequentAccessStorageSupported();

  const {
    selectedSummaryEndpoints: selectedEndpoints,
    setSelectedSummaryEndpoints: setSelectedEndpoints,
  } = useObjectStorageSelection();

  if (isIAStorageSupportedLoading) {
    return <CircleProgress />;
  }

  if (iaStorageSupportCheckErrors) {
    return <ErrorState errorText={iaStorageSupportCheckErrors[0].reason} />;
  }

  return (
    <>
      <DocumentTitleSegment segment="Summary" />

      <div
        style={{
          backgroundColor: 'var(--token-component-content-panel-background)',
          padding: 'var(--token-global-spacing-s20)',
        }}
      >
        {/* Remove when IA support is permanently enabled */}
        {!isInfrequentAccessStorageSupported && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--token-global-spacing-s8)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <h5>Endpoint Summary</h5>

              {objectStorageSummaryPageLinks && (
                <Link to="/object-storage/access-keys">Manage access keys</Link>
              )}
            </div>

            <div style={{ paddingBottom: 'var(--token-global-spacing-s16)' }}>
              <EndpointSummaryFilters
                keyClass="E"
                selectedEndpoints={selectedEndpoints['E']}
                setSelectedEndpoints={(endpoints) =>
                  setSelectedEndpoints({ ...selectedEndpoints, E: endpoints })
                }
              />
            </div>

            {!!selectedEndpoints['E'].length && (
              <StandardEndpointSummaryTable
                endpoints={selectedEndpoints['E'].map(
                  (selected) => selected.endpoint
                )}
              />
            )}
          </div>
        )}

        {isInfrequentAccessStorageSupported && (
          <Tabs border={false} size="small" spacing="medium">
            <Tab label="Standard">
              <EndpointSummaryFilters
                keyClass="E"
                selectedEndpoints={selectedEndpoints['E']}
                setSelectedEndpoints={(endpoints) =>
                  setSelectedEndpoints({ ...selectedEndpoints, E: endpoints })
                }
              />

              {!!selectedEndpoints['E'].length && (
                <StandardEndpointSummaryTable
                  endpoints={selectedEndpoints['E'].map(
                    (selected) => selected.endpoint
                  )}
                />
              )}
            </Tab>

            <Tab label="Infrequent Access">
              <EndpointSummaryFilters
                keyClass="IA"
                selectedEndpoints={selectedEndpoints['IA']}
                setSelectedEndpoints={(endpoints) =>
                  setSelectedEndpoints({ ...selectedEndpoints, IA: endpoints })
                }
              />

              <IAEndpointSummaryTable
                endpoints={selectedEndpoints['IA'].map(
                  (selected) => selected.endpoint
                )}
              />
            </Tab>
          </Tabs>
        )}
      </div>
    </>
  );
};
