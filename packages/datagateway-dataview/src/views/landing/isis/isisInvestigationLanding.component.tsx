import Assessment from '@mui/icons-material/Assessment';
import Business from '@mui/icons-material/Business';
import CalendarToday from '@mui/icons-material/CalendarToday';
import Fingerprint from '@mui/icons-material/Fingerprint';
import Public from '@mui/icons-material/Public';
import Save from '@mui/icons-material/Save';
import {
  Box,
  Divider,
  Grid,
  Paper,
  Tab,
  Tabs,
  Typography,
  styled,
} from '@mui/material';
import {
  AddToCartButton,
  ArrowTooltip,
  DataPublication,
  Dataset,
  DownloadButton,
  Investigation,
  Publication,
  Sample,
  externalSiteLink,
  formatBytes,
  getTooltipText,
  parseSearchToQuery,
  tableLink,
  useDataPublication,
  useDataPublicationsByFilters,
  useEntity,
} from 'datagateway-common';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate, useParams } from 'react-router';
import {
  checkInstrumentAndFacilityCycleId,
  checkInstrumentId,
  checkStudyDataPublicationId,
} from '../../../page/idCheckFunctions';
import WithIdCheck from '../../../page/withIdCheck';
import { StateType } from '../../../state/app.types';
import CitationFormatter from '../../citationFormatter.component';
import Branding from '../branding.component';

const Subheading = styled(Typography)(({ theme }) => ({
  marginTop: theme.spacing(1),
}));

const ShortInfoRow = styled('div')(({ theme }) => ({
  display: 'flex',
  marginTop: theme.spacing(1),
  marginBottom: theme.spacing(1),
}));

const shortInfoIconStyle = { mx: 1 };

const ShortInfoLabel = styled(Typography)({
  display: 'flex',
  width: '50%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});

const ShortInfoValue = styled(Typography)({
  width: '50%',
  textAlign: 'right',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});

const ActionButtonsContainer = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  '& button': {
    margin: 'auto',
    marginTop: theme.spacing(1),
  },
}));

interface FormattedUser {
  role?: string;
  contributorType?: string;
  fullName: string;
}

interface LandingPageProps {
  investigationId: string;
  dataPublication: boolean;
}

const InvestigationDataPublicationLandingPage = (
  props: LandingPageProps
): React.ReactElement => {
  const { investigationId } = props;

  const { data } = useDataPublication(parseInt(investigationId));

  const { data: studyDataPublications } = useDataPublicationsByFilters([
    {
      filterType: 'where',
      filterValue: JSON.stringify({
        'content.dataCollectionInvestigations.investigation.dataCollectionInvestigations.dataCollection.dataPublications.id':
          {
            eq: investigationId,
          },
      }),
    },
    {
      filterType: 'where',
      filterValue: JSON.stringify({
        'type.name': {
          eq: 'study',
        },
      }),
    },
  ]);

  const studyDataPublication = studyDataPublications?.[0];

  return (
    <CommonLandingPage
      data={data}
      studyDataPublication={studyDataPublication}
    />
  );
};

const InvestigationLandingPage = (
  props: LandingPageProps
): React.ReactElement => {
  const { investigationId } = props;
  const { data } = useEntity('investigation', 'id', investigationId, {
    filterType: 'include',
    filterValue: JSON.stringify([
      {
        investigationUsers: 'user',
      },
      'samples',
      'publications',
      'datasets',
      {
        dataCollectionInvestigations: {
          dataCollection: { dataPublications: 'type' },
        },
      },
      {
        investigationInstruments: 'instrument',
      },
    ]),
  });

  return <CommonLandingPage data={data} />;
};

interface CommonLandingPageProps {
  data?: DataPublication | Investigation;
  studyDataPublication?: DataPublication;
}

const CommonLandingPage = (
  props: CommonLandingPageProps
): React.ReactElement => {
  const [t] = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { view } = React.useMemo(
    () => parseSearchToQuery(location.search),
    [location.search]
  );
  const PIRole = useSelector((state: StateType) => state.dgdataview.PIRole);
  const localContactRole = useSelector(
    (state: StateType) => state.dgdataview.localContactRole
  );
  const doiHandleUrl = useSelector(
    (state: StateType) => state.dgcommon.urls.doiHandleUrl
  );
  const [value, setValue] = React.useState<'details'>('details');
  const { data, studyDataPublication } = props;

  const isInvestigation = data && 'visitId' in data;

  const formattedUsers = React.useMemo(() => {
    const principals: FormattedUser[] = [];
    const contacts: FormattedUser[] = [];
    const experimenters: FormattedUser[] = [];
    const users = isInvestigation ? data.investigationUsers : data?.users;
    if (users) {
      users.forEach((u) => {
        let user: { role?: string; fullName?: string } = {};
        if ('role' in u) user = { fullName: u.user?.fullName, role: u.role };
        if ('contributorType' in u)
          user = { fullName: u.fullName, role: u.contributorType };
        // Only keep users where we have their fullName
        const fullname = user.fullName;
        if (fullname) {
          if (user.role && new RegExp(PIRole).test(user.role)) {
            principals.push({
              fullName: fullname,
              role: t('datapublications.principal_investigator'),
            });
          } else if (
            user.role &&
            new RegExp(localContactRole).test(user.role)
          ) {
            contacts.push({
              fullName: fullname,
              contributorType: t('datapublications.local_contact'),
            });
          } else {
            experimenters.push({
              fullName: fullname,
              contributorType: t('datapublications.experimenter'),
            });
          }
        }
      });
    }
    // Ensure PIs are listed first, and sort within roles for consistency
    principals.sort((a, b) => a.fullName.localeCompare(b.fullName));
    contacts.sort((a, b) => a.fullName.localeCompare(b.fullName));
    experimenters.sort((a, b) => a.fullName.localeCompare(b.fullName));
    return principals.concat(experimenters, contacts);
  }, [PIRole, data, isInvestigation, localContactRole, t]);

  const formattedPublications = React.useMemo(() => {
    if (isInvestigation && data.publications) {
      return (data.publications as Publication[]).map(
        (publication) => publication.fullReference
      );
    }
  }, [data, isInvestigation]);

  const formattedSamples = React.useMemo(() => {
    if (isInvestigation && data.samples) {
      return (data.samples as Sample[]).map((sample) => sample.name);
    }
  }, [data, isInvestigation]);

  const shortInfo = isInvestigation
    ? [
        {
          content: () => data.visitId,
          label: t('investigations.visit_id'),
          icon: <Fingerprint sx={shortInfoIconStyle} />,
        },
        {
          content: function doiFormat() {
            return (
              data.doi &&
              externalSiteLink(
                `${doiHandleUrl}/${data.doi}`,
                data.doi,
                'isis-investigation-landing-doi-link'
              )
            );
          },
          label: t('investigations.doi'),
          icon: <Public sx={shortInfoIconStyle} />,
        },
        {
          content: function parentDoiFormat() {
            const studyDataPublication =
              data.dataCollectionInvestigations?.filter(
                (dci) =>
                  dci.dataCollection?.dataPublications?.[0]?.type?.name ===
                  'study'
              )?.[0]?.dataCollection?.dataPublications?.[0];
            return (
              studyDataPublication &&
              externalSiteLink(
                `${doiHandleUrl}/${studyDataPublication.pid}`,
                studyDataPublication.pid,
                'isis-investigations-landing-parent-doi-link'
              )
            );
          },
          label: t('investigations.parent_doi'),
          icon: <Public sx={shortInfoIconStyle} />,
        },
        {
          content: () => data.name,
          label: t('investigations.name'),
          icon: <Fingerprint sx={shortInfoIconStyle} />,
        },
        {
          content: () => {
            return formatBytes(data.fileSize);
          },
          label: t('investigations.size'),
          icon: <Save sx={shortInfoIconStyle} />,
        },
        {
          content: () => data.facility?.name,
          label: t('investigations.details.facility'),
          icon: <Business sx={shortInfoIconStyle} />,
        },
        {
          content: () =>
            data.investigationInstruments?.[0]?.instrument?.fullName ??
            data.investigationInstruments?.[0]?.instrument?.name,
          label: t('investigations.instrument'),
          icon: <Assessment sx={shortInfoIconStyle} />,
        },
        {
          content: () => data.releaseDate?.slice(0, 10),
          label: t('investigations.release_date'),
          icon: <CalendarToday sx={shortInfoIconStyle} />,
        },
        {
          content: () => data.startDate?.slice(0, 10),
          label: t('investigations.start_date'),
          icon: <CalendarToday sx={shortInfoIconStyle} />,
        },
        {
          content: () => data.endDate?.slice(0, 10),
          label: t('investigations.end_date'),
          icon: <CalendarToday sx={shortInfoIconStyle} />,
        },
      ]
    : [
        {
          content: function doiFormat() {
            return (
              data?.pid &&
              externalSiteLink(
                `${doiHandleUrl}/${data.pid}`,
                data.pid,
                'isis-investigation-landing-doi-link'
              )
            );
          },
          label: t('investigations.doi'),
          icon: <Public sx={shortInfoIconStyle} />,
        },
        {
          content: function doiFormat() {
            return (
              studyDataPublication &&
              studyDataPublication?.pid &&
              externalSiteLink(
                `${doiHandleUrl}/${studyDataPublication.pid}`,
                studyDataPublication.pid,
                'isis-investigations-landing-parent-doi-link'
              )
            );
          },
          label: t('investigations.parent_doi'),
          icon: <Public sx={shortInfoIconStyle} />,
        },
        {
          content: () => studyDataPublication && studyDataPublication.title,
          label: t('investigations.name'),
          icon: <Fingerprint sx={shortInfoIconStyle} />,
        },
        {
          content: () =>
            data?.content?.dataCollectionInvestigations?.[0].investigation
              ?.visitId ??
            (data?.pid.includes('-') && data.pid.split('-')[1]),
          label: t('investigations.visit_id'),
          icon: <Fingerprint sx={shortInfoIconStyle} />,
        },
        {
          content: () => data?.facility?.name,
          label: t('investigations.details.facility'),
          icon: <Business sx={shortInfoIconStyle} />,
        },
        {
          content: () =>
            data?.content?.dataCollectionInvestigations?.[0]?.investigation
              ?.investigationInstruments?.[0]?.instrument?.fullName ??
            data?.content?.dataCollectionInvestigations?.[0]?.investigation
              ?.investigationInstruments?.[0]?.instrument?.name,
          label: t('investigations.instrument'),
          icon: <Assessment sx={shortInfoIconStyle} />,
        },
        {
          content: () => data?.publicationDate?.slice(0, 10),
          label: t('investigations.release_date'),
          icon: <CalendarToday sx={shortInfoIconStyle} />,
        },
      ];

  const shortDatasetInfo = isInvestigation
    ? [
        {
          content: function doiFormat(entity: Dataset) {
            return (
              entity?.doi &&
              externalSiteLink(
                `${doiHandleUrl}/${entity.doi}`,
                entity.doi,
                'landing-study-doi-link'
              )
            );
          },
          label: t('datasets.doi'),
          icon: <Public sx={shortInfoIconStyle} />,
        },
      ]
    : [];

  return (
    <Paper
      data-testid="isis-investigation-landing"
      sx={{ margin: 1, padding: 1 }}
    >
      <Grid container sx={{ padding: 0.5 }}>
        <Grid item xs={12}>
          <Branding landingPageType="data" />
        </Grid>
        <Grid item xs={12}>
          <Paper square elevation={0} sx={{ mx: -1.5, px: 1.5 }}>
            <Tabs
              value={value}
              onChange={(_event, newValue) => setValue(newValue)}
              indicatorColor="secondary"
              textColor="secondary"
            >
              <Tab
                id="investigation-details-tab"
                aria-controls="investigation-details-panel"
                label={t('investigations.details.label')}
                value="details"
              />
              {typeof data !== 'undefined' &&
                (isInvestigation ||
                  data?.content?.dataCollectionInvestigations?.[0]
                    ?.investigation) && (
                  <Tab
                    id="investigation-datasets-tab"
                    label={t('investigations.details.datasets')}
                    onClick={() =>
                      navigate(
                        view
                          ? `${location.pathname}/dataset?view=${view}`
                          : `${location.pathname}/dataset`
                      )
                    }
                  />
                )}
            </Tabs>
            <Divider />
          </Paper>
        </Grid>
        <Grid item container xs={12} id="investigation-details-panel">
          {/* Long format information */}
          <Grid item xs>
            <Subheading variant="h5" aria-label="landing-investigation-title">
              {data?.title}
            </Subheading>

            <Typography aria-label="landing-investigation-summary">
              {isInvestigation
                ? data.summary && data.summary !== 'null'
                  ? data.summary
                  : t('doi_constants.no_description')
                : data?.description && data.description !== 'null'
                  ? data.description
                  : t('doi_constants.no_description')}
            </Typography>
            {formattedUsers.length > 0 && (
              <div>
                <Subheading
                  variant="h6"
                  aria-label="landing-investigation-users-label"
                >
                  {t('investigations.details.users.label')}
                </Subheading>
                {formattedUsers.map((user, i) => (
                  <Typography
                    aria-label={`landing-investigation-user-${i}`}
                    key={i}
                  >
                    <b>{user.role}:</b> {user.fullName}
                  </Typography>
                ))}
              </div>
            )}

            <Subheading
              variant="h6"
              aria-label="landing-investigation-publisher-label"
            >
              {t('datapublications.details.publisher')}
            </Subheading>
            <Typography aria-label="landing-investigation-publisher">
              {t('doi_constants.publisher.name')}
            </Typography>
            <CitationFormatter
              doi={isInvestigation ? data.doi : data?.pid}
              formattedUsers={formattedUsers}
              title={data?.title}
              startDate={
                isInvestigation ? data.startDate : data?.publicationDate
              }
            />

            {formattedSamples && (
              <div>
                <Subheading
                  variant="h6"
                  aria-label="landing-investigation-samples-label"
                >
                  {t('investigations.details.samples.label')}
                </Subheading>
                {formattedSamples.length === 0 && (
                  <Typography data-testid="investigation-details-panel-no-samples">
                    {t('investigations.details.samples.no_samples')}
                  </Typography>
                )}
                {formattedSamples.map((name, i) => (
                  <Typography
                    aria-label={`landing-investigation-sample-${i}`}
                    key={i}
                  >
                    {name}
                  </Typography>
                ))}
              </div>
            )}

            {formattedPublications && (
              <div>
                <Subheading
                  variant="h6"
                  aria-label="landing-investigation-publications-label"
                >
                  {t('investigations.details.publications.label')}
                </Subheading>
                {formattedPublications.length === 0 && (
                  <Typography data-testid="investigation-details-panel-no-publications">
                    {t('investigations.details.publications.no_publications')}
                  </Typography>
                )}
                {formattedPublications.map((reference, i) => (
                  <Typography
                    aria-label={`landing-investigation-reference-${i}`}
                    key={i}
                  >
                    {reference}
                  </Typography>
                ))}
              </div>
            )}
          </Grid>
          <Divider orientation="vertical" />
          {/* Short format information */}
          <Grid item xs={6} sm={5} md={4} lg={3} xl={2}>
            {shortInfo.map(
              (field, i) =>
                field.content() && (
                  <ShortInfoRow key={i}>
                    <ShortInfoLabel>
                      {field.icon}
                      {field.label}:
                    </ShortInfoLabel>
                    <ArrowTooltip title={getTooltipText(field.content())}>
                      <ShortInfoValue>{field.content()}</ShortInfoValue>
                    </ArrowTooltip>
                  </ShortInfoRow>
                )
            )}
            {/* Actions */}
            {(isInvestigation ||
              data?.content?.dataCollectionInvestigations?.[0]?.investigation
                ?.id) && (
              <ActionButtonsContainer data-testid="investigation-landing-action-container">
                <AddToCartButton
                  entityType="investigation"
                  allIds={
                    isInvestigation
                      ? [data.id]
                      : [
                          data.content?.dataCollectionInvestigations?.[0]
                            ?.investigation?.id as number,
                        ]
                  }
                  entityId={
                    isInvestigation
                      ? data.id
                      : (data.content?.dataCollectionInvestigations?.[0]
                          ?.investigation?.id as number)
                  }
                />
                <DownloadButton
                  entityType="investigation"
                  entityId={
                    isInvestigation
                      ? data.id
                      : (data.content?.dataCollectionInvestigations?.[0]
                          ?.investigation?.id as number)
                  }
                  entityName={
                    isInvestigation
                      ? data.name
                      : (data.content?.dataCollectionInvestigations?.[0]
                          ?.investigation?.name as string)
                  }
                  entitySize={
                    (isInvestigation
                      ? data.fileSize
                      : (data.content?.dataCollectionInvestigations?.[0]
                          ?.investigation?.fileSize as number)) ?? -1
                  }
                />
              </ActionButtonsContainer>
            )}
            {/* Parts */}
            {(isInvestigation
              ? data
              : data?.content?.dataCollectionInvestigations?.[0]?.investigation
            )?.datasets?.map((dataset, i) => (
              <Box key={i} sx={{ my: 1 }}>
                <Divider />
                <Subheading
                  variant="h6"
                  align="center"
                  aria-label="landing-investigation-part-label"
                >
                  {tableLink(
                    `${location.pathname}/dataset/${dataset.id}`,
                    `${t('datasets.dataset')}: ${dataset.name}`,
                    view
                  )}
                </Subheading>
                {shortDatasetInfo.map(
                  (field, i) =>
                    field.content(dataset as Dataset) && (
                      <ShortInfoRow key={i}>
                        <ShortInfoLabel>
                          {field.icon}
                          {field.label}:
                        </ShortInfoLabel>
                        <ArrowTooltip
                          title={getTooltipText(
                            field.content(dataset as Dataset)
                          )}
                        >
                          <ShortInfoValue>
                            {field.content(dataset as Dataset)}
                          </ShortInfoValue>
                        </ArrowTooltip>
                      </ShortInfoRow>
                    )
                )}
                <ActionButtonsContainer
                  data-testid={`investigation-landing-dataset-${i}-action-container`}
                >
                  <AddToCartButton
                    entityType="dataset"
                    allIds={[dataset.id]}
                    entityId={dataset.id}
                  />
                  <DownloadButton
                    entityType="dataset"
                    entityId={dataset.id}
                    entityName={dataset.name}
                    entitySize={dataset.fileSize ?? -1}
                  />
                </ActionButtonsContainer>
              </Box>
            ))}
          </Grid>
        </Grid>
      </Grid>
    </Paper>
  );
};

export const BaseISISInvestigationLandingPage = (
  props: LandingPageProps
): React.ReactElement => {
  if (props.dataPublication) {
    return <InvestigationDataPublicationLandingPage {...props} />;
  } else {
    return <InvestigationLandingPage {...props} />;
  }
};

const ISISInvestigationLandingPage = (props: { dataPublication: boolean }) => {
  const {
    instrumentId = '',
    dataPublicationId = '',
    facilityCycleId = '',
    investigationId = '',
  } = useParams();
  const checkingPromise = props.dataPublication
    ? Promise.all([
        checkInstrumentId(parseInt(instrumentId), parseInt(dataPublicationId)),
        checkStudyDataPublicationId(
          parseInt(dataPublicationId),
          parseInt(investigationId)
        ),
      ]).then((values) => !values.includes(false))
    : checkInstrumentAndFacilityCycleId(
        parseInt(instrumentId),
        parseInt(facilityCycleId),
        parseInt(investigationId)
      );

  return (
    <WithIdCheck checkingPromise={checkingPromise}>
      <BaseISISInvestigationLandingPage
        dataPublication={props.dataPublication}
        // for dataPublication views, investigationId = investigationDataPublicationId
        investigationId={investigationId}
      />
    </WithIdCheck>
  );
};

export default ISISInvestigationLandingPage;
