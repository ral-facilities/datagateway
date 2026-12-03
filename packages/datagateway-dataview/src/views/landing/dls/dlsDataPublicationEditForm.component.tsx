import { Box, CircularProgress, Grid, Paper, Typography } from '@mui/material';
import {
  BioPortalTerm,
  ContributorType,
  ContributorUser,
  DOIConfirmDialog,
  DOIFundingReference,
  DOIMetadataConfirmation,
  DOIMetadataForm,
  NO_FUNDER_OPTION_FUNDINGIDENTIFIER,
  RelatedIdentifier,
  isMintabilityErrorExpected,
  readSciGatewayToken,
  useCart,
  useDOI,
  useDataPublication,
  useDataPublicationsByFilters,
  useDeleteDraftVersion,
  useDraftVersionDOI,
  useFunders,
  useIsCartMintable,
  usePublishDraftVersion,
} from 'datagateway-common';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Navigate, generatePath, useLocation, useParams } from 'react-router';
import { paths } from '../../../page/pageContainer.component';
import { StateType } from '../../../state/app.types';
import DLSDataPublicationDataEditor, {
  TransferListItem,
} from './dlsDataPublicationDataEditor.component';
import { compareDataPublicationUsersByOrderKey } from './dlsDataPublicationLanding.component';

interface BaseDLSDataPublicationEditFormProps {
  dataPublicationId: string;
}

const BaseDLSDataPublicationEditForm: React.FC<
  BaseDLSDataPublicationEditFormProps
> = (props) => {
  const { dataPublicationId } = props;
  const [selectedUsers, setSelectedUsers] = React.useState<ContributorUser[]>(
    []
  );
  const [relatedIdentifiers, setRelatedIdentifiers] = React.useState<
    RelatedIdentifier[]
  >([]);
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [techniques, setTechniques] = React.useState<BioPortalTerm[]>([]);
  const [subjects, setSubjects] = React.useState<string[]>([]);
  const [samples, setSamples] = React.useState<string[]>([]);
  const [fundingReferences, setFundingReferences] = React.useState<
    DOIFundingReference[]
  >([]);

  const [showMintConfirmation, setShowMintConfirmation] = React.useState(false);
  const [showMetadataConfirmation, setShowMetadataConfirmation] =
    React.useState(false);

  const doiMinterUrl = useSelector(
    (state: StateType) => state.dgcommon.urls.doiMinterUrl
  );
  const dataCiteUrl = useSelector(
    (state: StateType) => state.dgcommon.urls.dataCiteUrl
  );
  const bioportalUrl = useSelector(
    (state: StateType) => state.dgcommon.urls.bioportalUrl
  );
  const doiHandleUrl = useSelector(
    (state: StateType) => state.dgcommon.urls.doiHandleUrl
  );
  const rorApiUrl = useSelector(
    (state: StateType) => state.dgcommon.urls.rorApiUrl
  );
  const localContactRole = useSelector(
    (state: StateType) => state.dgdataview.localContactRole
  );
  const disableContributors = useSelector(
    (state: StateType) => state.dgcommon.features?.disableContributors ?? false
  );

  const { data: dataPublication } = useDataPublication(
    parseInt(dataPublicationId)
  );
  const { data: dataciteData } = useDOI(dataPublication?.pid);

  const { data: versionDataPublications } = useDataPublicationsByFilters(
    [
      {
        filterType: 'where',
        filterValue: JSON.stringify({
          'relatedItems.relationType': { eq: 'IsVersionOf' },
        }),
      },
      {
        filterType: 'where',
        filterValue: JSON.stringify({
          'relatedItems.identifier': { eq: dataPublication?.pid },
        }),
      },
      {
        filterType: 'include',
        filterValue: JSON.stringify([
          {
            content: {
              dataCollectionInvestigations: {
                investigation: {
                  investigationInstruments: 'instrument',
                },
              },
              dataCollectionDatasets: 'dataset',
              dataCollectionDatafiles: 'datafile',
            },
          },
        ]),
      },
      { filterType: 'order', filterValue: JSON.stringify('createTime desc') },
    ],
    !!dataPublication?.pid
  );
  const versionDataPublication = versionDataPublications?.[0];

  const { data: fundersList } = useFunders(
    import.meta.env.VITE_DATAVIEW_BUILD_DIRECTORY
      ? import.meta.env.VITE_DATAVIEW_BUILD_DIRECTORY + 'funders.json'
      : '/funders.json'
  );

  React.useEffect(() => {
    if (dataPublication) {
      setTitle(dataPublication.title);
      setDescription(dataPublication.description ?? '');
      setSelectedUsers(
        dataPublication.users
          ?.toSorted(compareDataPublicationUsersByOrderKey)
          .map((user) => ({
            id: user.id,
            fullName: user.fullName,
            name: user.user?.name ?? user.fullName, // we're in trouble if user.user.name is undefined...
            contributor_type: user.contributorType as ContributorType,
            email: user.email,
            affiliation: user.affiliations?.[0]?.name,
          })) ?? []
      );
    }
  }, [dataPublication]);

  React.useEffect(() => {
    if (dataciteData) {
      setRelatedIdentifiers(
        dataciteData.attributes.relatedIdentifiers
          // filter out our generated versions from here
          ?.filter(
            (relatedItem) =>
              !relatedItem.relationType.includes('Version') &&
              !relatedItem.relationType.includes('Part') &&
              !relatedItem.relationType.includes('Collect')
          )
          .map(
            (relatedItem) =>
              ({
                identifier: relatedItem.relatedIdentifier,
                relationType: relatedItem.relationType,
                relatedItemType: relatedItem.resourceTypeGeneral,
                relatedIdentifierType: relatedItem.relatedIdentifierType,
              }) satisfies RelatedIdentifier
          ) ?? []
      );
      const originalSubjects: string[] = [];
      const originalSamples: string[] = [];
      const originalTechniques: BioPortalTerm[] = [];
      dataciteData.attributes.subjects.forEach((s) => {
        if (s.valueUri && s.subjectScheme?.includes('PaNET')) {
          originalTechniques.push({
            '@id': s.valueUri,
            prefLabel: s.subject,
            links: { descendants: '' }, // just put empty string here - it's not needed once it's selected
          });
        } else if (s.subject.startsWith('sample:')) {
          originalSamples.push(s.subject.replace('sample:', ''));
        } else {
          originalSubjects.push(s.subject);
        }
      });
      setSubjects(originalSubjects);
      setSamples(originalSamples);
      setTechniques(originalTechniques);
      setFundingReferences(dataciteData.attributes.fundingReferences);
    }
  }, [dataciteData]);

  const [content, setContent] = React.useState<TransferListItem[]>([]);
  const [unselectedContent, setUnselectedContent] = React.useState<
    TransferListItem[]
  >([]);

  React.useEffect(() => {
    if (versionDataPublication) {
      setContent([
        ...(versionDataPublication?.content?.dataCollectionInvestigations
          ?.filter(
            (dci): dci is Required<typeof dci> =>
              typeof dci.investigation !== 'undefined'
          )
          .map((dci) => ({
            id: dci.investigation.id,
            label: dci.investigation.title,
            entityType: 'investigation' as const,
          })) ?? []),
        ...(versionDataPublication?.content?.dataCollectionDatasets
          ?.filter(
            (dcd): dcd is Required<typeof dcd> =>
              typeof dcd.dataset !== 'undefined'
          )
          .map((dcd) => ({
            id: dcd.dataset.id,
            label: dcd.dataset.name,
            entityType: 'dataset' as const,
          })) ?? []),
        ...(versionDataPublication?.content?.dataCollectionDatafiles
          ?.filter(
            (dcd): dcd is Required<typeof dcd> =>
              typeof dcd.datafile !== 'undefined'
          )
          ?.map((dcd) => ({
            id: dcd.datafile.id,
            label: dcd.datafile.name,
            entityType: 'datafile' as const,
          })) ?? []),
      ]);
    }
  }, [versionDataPublication]);

  const {
    mutateAsync: mintDraftVersionDOI,
    status: mintDraftVersionStatus,
    data: mintDraftVersionData,
  } = useDraftVersionDOI();

  const draftVersionDataPublicationId =
    mintDraftVersionData?.version.data_publication_id;

  const {
    mutate: publishVersionDraft,
    status: publishingVersionStatus,
    data: publishVersionData,
    error: publishVersionError,
  } = usePublishDraftVersion();

  const { mutateAsync: deleteVersionDraft, status: deleteVersionDraftStatus } =
    useDeleteDraftVersion();

  const { data: cart } = useCart();
  const { isPending: cartMintabilityLoading, error: mintableError } =
    useIsCartMintable(cart, doiMinterUrl);

  const unmintableEntityIDs = React.useMemo(
    () =>
      mintableError !== null &&
      isMintabilityErrorExpected(mintableError) &&
      mintableError?.response?.data &&
      'investigation_ids' in mintableError.response.data
        ? mintableError.response.data
        : undefined,
    [mintableError]
  );

  const [loadedUnselectedContent, setLoadedUnselectedContent] =
    React.useState(false);

  React.useEffect(() => {
    if (
      cart &&
      content.length > 0 &&
      !cartMintabilityLoading &&
      !loadedUnselectedContent
    ) {
      setUnselectedContent(
        cart
          .filter((cartItem) =>
            content.every((item) => item.id !== cartItem.entityId)
          )
          .map((cartItem) => ({
            id: cartItem.entityId,
            label: cartItem.name,
            entityType: cartItem.entityType,
            disabled:
              cartItem.entityType === 'datafile'
                ? typeof unmintableEntityIDs?.datafile_ids?.[
                    cartItem.entityId
                  ] !== 'undefined'
                : cartItem.entityType === 'dataset'
                  ? typeof unmintableEntityIDs?.dataset_ids?.[
                      cartItem.entityId
                    ] !== 'undefined'
                  : typeof unmintableEntityIDs?.investigation_ids?.[
                      cartItem.entityId
                    ] !== 'undefined',
          }))
      );
      setLoadedUnselectedContent(true);
    }
  }, [
    cart,
    cartMintabilityLoading,
    content,
    loadedUnselectedContent,
    unmintableEntityIDs,
  ]);

  const location = useLocation();
  const locationState: { fromEdit: boolean } | undefined = location.state;

  const [t] = useTranslation();

  const handleMintClick = React.useCallback(() => {
    if (dataPublication && versionDataPublication) {
      const creatorsList = selectedUsers
        .filter(
          (user) =>
            // the user requesting the mint is added automatically
            // by the backend, so don't pass them to the backend
            user.name !== readSciGatewayToken().username
        )
        .map((user) => ({
          username: user.name,
          contributor_type: user.contributor_type as ContributorType, // we check this is true in the disabled field above
        }));
      mintDraftVersionDOI({
        contentDataPublicationId: dataPublicationId,
        content: {
          investigation_ids: content
            .filter((v) => v.entityType === 'investigation')
            .map((i) => i.id),
          dataset_ids: content
            .filter((v) => v.entityType === 'dataset')
            .map((d) => d.id),
          datafile_ids: content
            .filter((v) => v.entityType === 'datafile')
            .map((d) => d.id),
        },
        doiMetadata: {
          title,
          description,
          creators: creatorsList.length > 0 ? creatorsList : undefined,
          related_items: relatedIdentifiers,
          subjects: [
            ...subjects.map((s) => ({
              subject: s,
            })),
            ...samples.map((s) => ({
              subject: `sample:${s}`,
            })),
            ...techniques.map((t) => ({
              subject: t.prefLabel,
              subjectScheme:
                'Photon and Neutron Experimental Techniques (PaNET) ontology',
              schemeUri: 'http://purl.org/pan-science/PaNET/',
              valueUri: t['@id'],
            })),
          ],
          funding_references:
            fundingReferences[0].funderIdentifier !==
            NO_FUNDER_OPTION_FUNDINGIDENTIFIER
              ? fundingReferences
              : undefined,
        },
      }).then(() => {
        setShowMetadataConfirmation(true);
      });
    }
  }, [
    content,
    dataPublication,
    dataPublicationId,
    description,
    fundingReferences,
    mintDraftVersionDOI,
    relatedIdentifiers,
    samples,
    selectedUsers,
    subjects,
    techniques,
    title,
    versionDataPublication,
  ]);

  const handleConfirmClick = React.useCallback(() => {
    if (draftVersionDataPublicationId) {
      setShowMintConfirmation(true);

      publishVersionDraft({
        contentDataPublicationId: dataPublicationId,
        draftVersionDataPublicationId,
      });
    }
  }, [dataPublicationId, draftVersionDataPublicationId, publishVersionDraft]);

  const handleBackClick = React.useCallback(() => {
    if (draftVersionDataPublicationId)
      deleteVersionDraft({
        contentDataPublicationId: dataPublicationId,
        draftVersionDataPublicationId,
      }).finally(() => {
        // finally instead of then is that we should let the user go back even if delete fails
        // we'll need a job to clear up lingering drafts anyway
        setShowMetadataConfirmation(false);
      });
  }, [draftVersionDataPublicationId, deleteVersionDraft, dataPublicationId]);

  // redirect if the user tries to access the link directly instead of from the edit button
  if (!locationState?.fromEdit) {
    const landingPageUrl = generatePath(
      paths.landing.dlsDataPublicationLanding,
      {
        dataPublicationId,
      }
    );
    return <Navigate to={landingPageUrl} replace={true} />;
  }

  return (
    <Box m={1}>
      <>
        {showMetadataConfirmation ? (
          <DOIMetadataConfirmation
            draftMetadata={mintDraftVersionData?.version.attributes}
            onBackClick={handleBackClick}
            onConfirmClick={handleConfirmClick}
            deleteLoading={deleteVersionDraftStatus === 'pending'}
            publishLoading={publishingVersionStatus === 'pending'}
            doiHandleUrl={doiHandleUrl}
          />
        ) : (
          <Box>
            {/* need to specify colour is textPrimary since this Typography is not in a Paper */}
            <Typography variant="h5" component="h2" color="textPrimary">
              {t('DOIGenerationForm.page_header')}
            </Typography>
            <Typography variant="body1" component="p" color="textPrimary">
              {t('DOIGenerationForm.page_description')}
            </Typography>
            <Paper sx={{ padding: 1 }}>
              {/* use row-reverse, justifyContent start and the "wrong" order of components to make overflow layout nice
                  i.e. data summary presented at top before DOI form, but in non-overflow
                  mode it's DOI form on left and data summary on right */}
              <Grid
                container
                direction="row-reverse"
                justifyContent="start"
                spacing={2}
              >
                <Grid container item direction="column" xs lg={6}>
                  {!loadedUnselectedContent ? (
                    <CircularProgress sx={{ alignSelf: 'center' }} />
                  ) : (
                    <DLSDataPublicationDataEditor
                      unselectedContent={unselectedContent}
                      content={content}
                      changeContent={setContent}
                      changeUnselectedContent={setUnselectedContent}
                    />
                  )}
                </Grid>
                <DOIMetadataForm
                  xs
                  lg={6}
                  dataCiteUrl={dataCiteUrl}
                  doiMinterUrl={doiMinterUrl}
                  bioportalUrl={bioportalUrl}
                  doiHandleUrl={doiHandleUrl}
                  rorApiUrl={rorApiUrl}
                  title={title}
                  setTitle={setTitle}
                  description={description}
                  setDescription={setDescription}
                  selectedUsers={selectedUsers}
                  setSelectedUsers={setSelectedUsers}
                  relatedIdentifiers={relatedIdentifiers}
                  setRelatedIdentifiers={setRelatedIdentifiers}
                  techniques={techniques}
                  setTechniques={setTechniques}
                  samples={samples}
                  setSamples={setSamples}
                  subjects={subjects}
                  setSubjects={setSubjects}
                  fundingReferences={fundingReferences}
                  setFundingReferences={setFundingReferences}
                  fundersList={fundersList}
                  disableMintButton={false}
                  mintLoading={mintDraftVersionStatus === 'pending'}
                  onMintClick={handleMintClick}
                  localContactRole={localContactRole}
                  disableContributors={disableContributors}
                />
              </Grid>
            </Paper>
          </Box>
        )}
        {/* Show the download confirmation dialog. */}
        <DOIConfirmDialog
          open={showMintConfirmation}
          mintingStatus={publishingVersionStatus}
          data={publishVersionData}
          error={publishVersionError}
          setClose={() => setShowMintConfirmation(false)}
        />
      </>
    </Box>
  );
};

const DLSDataPublicationEditForm = () => {
  const { dataPublicationId = '' } = useParams();

  return (
    <BaseDLSDataPublicationEditForm dataPublicationId={dataPublicationId} />
  );
};

export default DLSDataPublicationEditForm;
