import { createTestQueryClient } from "../../../query/client";
import { queryKeys } from "../../../query/keys";
import {
  datasetDetailFixture,
  datasetFixtures,
  documentFixtures,
  migrationFixtures,
  statusFixture,
  taxFixtures,
} from "../__fixtures__/bxWealth";

/** Query client seeded with the complete BX Wealth fixture set. */
export function bxStoryClient() {
  const client = createTestQueryClient();
  client.setQueryData(queryKeys.bxWealth.status(), statusFixture);
  client.setQueryData(queryKeys.bxWealth.documents(), {
    items: documentFixtures,
    total: 319,
    limit: 50,
    offset: 0,
  });
  client.setQueryData(queryKeys.bxWealth.tax(), {
    items: taxFixtures,
    total: 111,
    limit: 50,
    offset: 0,
  });
  client.setQueryData(queryKeys.bxWealth.datasets(), {
    items: datasetFixtures,
    total: datasetFixtures.length,
    limit: 50,
    offset: 0,
  });
  client.setQueryData(
    queryKeys.bxWealth.dataset("dataset-3"),
    datasetDetailFixture,
  );
  client.setQueryData(queryKeys.bxWealth.migrations(), {
    items: migrationFixtures,
    total: migrationFixtures.length,
    limit: 50,
    offset: 0,
  });
  return client;
}
