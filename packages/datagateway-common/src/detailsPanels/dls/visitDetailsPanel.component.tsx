import { Divider, Grid, styled, Tab, Tabs, Typography } from '@mui/material';
import { format, isValid, isMatch, parse } from 'date-fns';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useInvestigationDetails } from '../../api';
import { Entity, Investigation } from '../../app.types';
import {
  DlsVisitDetailsPanelChangeTabPayload,
  DlsVisitDetailsPanelChangeTabType,
} from '../../state/actions/actions.types';
import type { StateType } from '../../state/app.types';
import type { Action } from '../../state/reducers/createReducer';
import { formatBytes } from '../../table/cellRenderers/cellContentRenderers';
import { dedupeInvestigationUsers } from '../../utils';
import { QueueVisitButton } from '../../views/queueButtons.component';

const StyledGrid = styled(Grid)(({ theme }) => ({
  padding: theme.spacing(2),
}));

const StyledDivider = styled(Divider)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

interface VisitDetailsPanelProps {
  rowData: Entity;
  detailsPanelResize?: () => void;
}

const DEFAULT_TAB: DlsVisitDetailsPanelTab = 'details';

export type DlsVisitDetailsPanelTab =
  | 'details'
  | 'users'
  | 'samples'
  | 'publications'
  | 'parameters'
  | 'funders';

const VisitDetailsPanel = (
  props: VisitDetailsPanelProps
): React.ReactElement => {
  const { rowData, detailsPanelResize } = props;
  const [t] = useTranslation();
  const { data } = useInvestigationDetails(rowData.id);
  const investigationData: Investigation = {
    ...data,
    ...(rowData as Investigation),
  };
  const selectedTab = useSelector<
    StateType,
    DlsVisitDetailsPanelTab | undefined
  >(
    (state) => data && state.dgcommon.dlsVisitDetailsPanel[data.id]?.selectedTab
  );
  const dispatch = useDispatch();

  const changeTab = React.useCallback(
    (newTab: DlsVisitDetailsPanelTab) => {
      const id = data?.id;
      if (id) {
        dispatch<Action>({
          type: DlsVisitDetailsPanelChangeTabType,
          payload: {
            newTab,
            investigationId: id,
          } as DlsVisitDetailsPanelChangeTabPayload,
        });
      }
    },
    [data?.id, dispatch]
  );

  React.useLayoutEffect(() => {
    if (detailsPanelResize && selectedTab) detailsPanelResize();
  }, [selectedTab, detailsPanelResize]);

  React.useEffect(() => {
    if (data && !selectedTab) {
      // register the selected tab for this visit's details panel
      // for the first time.
      // go to the default tab on first render
      changeTab(DEFAULT_TAB);
    }
  }, [data, selectedTab, changeTab]);

  function formatParameterDateTimeValue(dateTime: string): string {
    const formatWithoutSubseconds = 'yyyy-MM-dd HH:mm:ssXXX';
    const formatWithSubseconds = 'yyyy-MM-dd HH:mm:ss.SSSSSSXXX';

    const date = isMatch(dateTime, formatWithSubseconds)
      ? parse(dateTime, formatWithSubseconds, new Date())
      : parse(dateTime, formatWithoutSubseconds, new Date());

    return isValid(date) ? format(date, 'yyyy-MM-dd') : date.toString();
  }

  const dedupedInvestigationUsers = investigationData.investigationUsers
    ? dedupeInvestigationUsers(investigationData.investigationUsers)
    : undefined;

  return (
    <div
      data-testid="dls-visit-details-panel"
      id="details-panel"
      style={{ minWidth: 0 }}
    >
      <Tabs
        variant="scrollable"
        textColor="secondary"
        indicatorColor="secondary"
        scrollButtons="auto"
        value={selectedTab ?? DEFAULT_TAB}
        onChange={(_event, newValue) => changeTab(newValue)}
        aria-label={t('investigations.details.tabs_label')}
      >
        <Tab
          id="visit-details-tab"
          aria-controls="visit-details-panel"
          label={t('investigations.details.label')}
          value="details"
        />
        {dedupedInvestigationUsers && (
          <Tab
            id="visit-users-tab"
            aria-controls="visit-users-panel"
            label={t('investigations.details.users.label')}
            value="users"
          />
        )}
        {investigationData.samples && (
          <Tab
            id="visit-samples-tab"
            aria-controls="visit-samples-panel"
            label={t('investigations.details.samples.label')}
            value="samples"
          />
        )}
        {investigationData.parameters && (
          <Tab
            id="visit-parameters-tab"
            aria-controls="visit-parameters-panel"
            label={t('investigations.details.parameters.label')}
            value="parameters"
          />
        )}
        {investigationData.publications && (
          <Tab
            id="visit-publications-tab"
            aria-controls="visit-publications-panel"
            label={t('investigations.details.publications.label')}
            value="publications"
          />
        )}
        {investigationData.fundingReferences && (
          <Tab
            id="funding-reference-tab"
            aria-controls="funding-reference-panel"
            label={t('investigations.details.funding_references.label')}
            value="funders"
          />
        )}
      </Tabs>
      <div
        id="visit-details-panel"
        aria-labelledby="visit-details-tab"
        role="tabpanel"
        hidden={selectedTab !== 'details'}
      >
        <StyledGrid container direction="column">
          <Grid item xs>
            <Typography variant="h6">
              <b>{investigationData.name}</b>
            </Typography>
            <StyledDivider />
          </Grid>
          <Grid item xs>
            <QueueVisitButton investigation={investigationData} />
          </Grid>
          <Grid item xs>
            <Typography variant="overline">
              {t('investigations.details.title')}
            </Typography>
            <Typography>
              <b>{investigationData.title}</b>
            </Typography>
          </Grid>
          <Grid item xs>
            <Typography variant="overline">
              {t('investigations.details.visit_id')}
            </Typography>
            <Typography>
              <b>{investigationData.visitId}</b>
            </Typography>
          </Grid>
          <Grid item xs>
            <Typography variant="overline">
              {t('investigations.details.summary')}
            </Typography>
            <Typography>
              <b>
                {investigationData.summary &&
                investigationData.summary !== 'null'
                  ? investigationData.summary
                  : `${t('investigations.details.summary')} not provided`}
              </b>
            </Typography>
          </Grid>
          <Grid item xs>
            <Typography variant="overline">
              {t('investigations.details.start_date')}
            </Typography>
            <Typography>
              <b>
                {investigationData.startDate &&
                investigationData.startDate !== 'null'
                  ? new Date(investigationData.startDate).toLocaleDateString()
                  : `${t('investigations.details.start_date')} not provided`}
              </b>
            </Typography>
          </Grid>
          <Grid item xs>
            <Typography variant="overline">
              {t('investigations.details.end_date')}
            </Typography>
            <Typography>
              <b>
                {investigationData.endDate &&
                investigationData.endDate !== 'null'
                  ? new Date(investigationData.endDate).toLocaleDateString()
                  : `${t('investigations.details.end_date')} not provided`}
              </b>
            </Typography>
          </Grid>
          <Grid item xs>
            <Typography variant="overline">
              {t('investigations.details.size')}
            </Typography>
            <Typography>
              <b>{formatBytes(investigationData.fileSize)}</b>
            </Typography>
          </Grid>
        </StyledGrid>
      </div>
      {dedupedInvestigationUsers && (
        <div
          id="visit-users-panel"
          aria-labelledby="visit-users-tab"
          role="tabpanel"
          hidden={selectedTab !== 'users'}
        >
          <StyledGrid container direction="column">
            <Typography variant="overline">
              {t('investigations.details.users.name', {
                count: dedupedInvestigationUsers.length,
              })}
            </Typography>
            {dedupedInvestigationUsers.length > 0 ? (
              dedupedInvestigationUsers.map((investigationUser) => (
                <Grid key={investigationUser.user.id} item xs>
                  <Typography>
                    <b>
                      {investigationUser.user.fullName ||
                        investigationUser.user.name}
                    </b>
                    {` (${investigationUser.roles.join(', ')})`}
                  </Typography>
                </Grid>
              ))
            ) : (
              <Typography data-testid="visit-details-panel-no-name">
                <b>{t('investigations.details.users.no_name')}</b>
              </Typography>
            )}
          </StyledGrid>
        </div>
      )}
      {investigationData.samples && (
        <div
          id="visit-samples-panel"
          aria-labelledby="visit-samples-tab"
          role="tabpanel"
          hidden={selectedTab !== 'samples'}
        >
          <StyledGrid container direction="column">
            <Typography variant="overline">
              {t('investigations.details.samples.name', {
                count: investigationData.samples.length,
              })}
            </Typography>
            {investigationData.samples.length > 0 ? (
              investigationData.samples.map((sample) => {
                return (
                  <Grid key={sample.id} item xs>
                    <Typography>
                      {sample.type?.name ? `${sample.type.name}: ` : ''}
                      <b>{sample.name}</b>
                    </Typography>
                  </Grid>
                );
              })
            ) : (
              <Typography data-testid="visit-details-panel-no-samples">
                <b>{t('investigations.details.samples.no_samples')}</b>
              </Typography>
            )}
          </StyledGrid>
        </div>
      )}
      {investigationData.parameters && (
        <div
          id="investigation-parameters-panel"
          aria-labelledby="investigation-parameters-tab"
          role="tabpanel"
          hidden={selectedTab !== 'parameters'}
        >
          <StyledGrid id="parameter-grid" container direction="column">
            {investigationData.parameters.length > 0 ? (
              investigationData.parameters.map((parameter) => {
                switch (parameter.type.valueType) {
                  case 'STRING':
                    return (
                      <Grid key={parameter.id} item xs>
                        <Typography variant="overline">
                          {parameter.type.name}
                        </Typography>
                        <Typography>
                          <b>{parameter.stringValue}</b>
                        </Typography>
                      </Grid>
                    );
                  case 'NUMERIC':
                    return (
                      <Grid key={parameter.id} item xs>
                        <Typography variant="overline">
                          {parameter.type.name}
                        </Typography>
                        <Typography>
                          <b>{parameter.numericValue}</b> {parameter.type.units}
                        </Typography>
                      </Grid>
                    );
                  case 'DATE_AND_TIME':
                    return (
                      <Grid key={parameter.id} item xs>
                        <Typography variant="overline">
                          {parameter.type.name}
                        </Typography>
                        <Typography>
                          <b>
                            {parameter.dateTimeValue &&
                              formatParameterDateTimeValue(
                                parameter.dateTimeValue
                              )}
                          </b>
                        </Typography>
                      </Grid>
                    );
                  default:
                    return null;
                }
              })
            ) : (
              <Typography data-testid="investigation-details-panel-no-parameters">
                <b>{t('investigations.details.parameters.no_parameters')}</b>
              </Typography>
            )}
          </StyledGrid>
        </div>
      )}
      {investigationData.publications && (
        <div
          id="visit-publications-panel"
          aria-labelledby="visit-publications-tab"
          role="tabpanel"
          hidden={selectedTab !== 'publications'}
        >
          <StyledGrid container direction="column">
            <Typography variant="overline">
              {t('investigations.details.publications.reference', {
                count: investigationData.publications.length,
              })}
            </Typography>
            {investigationData.publications.length > 0 ? (
              investigationData.publications.map((publication) => {
                return (
                  <Grid key={publication.id} item xs>
                    <Typography>
                      <b>{publication.fullReference}</b>
                    </Typography>
                  </Grid>
                );
              })
            ) : (
              <Typography data-testid="visit-details-panel-no-publications">
                <b>
                  {t('investigations.details.publications.no_publications')}
                </b>
              </Typography>
            )}
          </StyledGrid>
        </div>
      )}
      {investigationData.fundingReferences && (
        <div
          id="funding-reference-panel"
          aria-labelledby="funding-reference-tab"
          role="tabpanel"
          hidden={selectedTab !== 'funders'}
        >
          <StyledGrid container direction="column">
            <Typography variant="overline">
              {t('investigations.details.funding_references.label')}
            </Typography>
            {investigationData.fundingReferences.length > 0 ? (
              investigationData.fundingReferences.map((fundingReference) => (
                <Grid key={fundingReference.funderIdentifier} item xs>
                  <Typography>
                    <b>{fundingReference.funderName}</b>
                    {` (${fundingReference.funderIdentifier})`}
                  </Typography>
                </Grid>
              ))
            ) : (
              <Typography data-testid="visit-details-panel-no-funders">
                <b>
                  {t(
                    'investigations.details.funding_references.no_funding_references'
                  )}
                </b>
              </Typography>
            )}
          </StyledGrid>
        </div>
      )}
    </div>
  );
};

export default VisitDetailsPanel;
