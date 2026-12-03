import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  render,
  screen,
  waitFor,
  within,
  type RenderResult,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserEvent } from '@testing-library/user-event/setup/setup';
import axios, { AxiosResponse } from 'axios';
import {
  ContributorType,
  DOIIdentifierType,
  DOIRelationType,
  DOIResourceType,
  DataCiteDOI,
  DataPublication,
  DataPublicationUser,
  dGCommonInitialState,
  readSciGatewayToken,
} from 'datagateway-common';
import { Provider } from 'react-redux';
import {
  MemoryRouter,
  Route,
  Routes,
  generatePath,
  useLocation,
} from 'react-router';
import configureStore from 'redux-mock-store';
import thunk from 'redux-thunk';
import { paths } from '../../../page/pageContainer.component';
import { StateType } from '../../../state/app.types';
import { initialState as dgDataViewInitialState } from '../../../state/reducers/dgdataview.reducer';
import DLSDataPublicationLandingPage from './dlsDataPublicationLanding.component';

vi.mock('datagateway-common', async () => {
  const originalModule = await vi.importActual('datagateway-common');

  return {
    __esModule: true,
    ...originalModule,
    readSciGatewayToken: vi.fn(),
  };
});

// used to verify the location state is correct
const MockEditPage = () => {
  const { state } = useLocation();
  return <div data-testid="mock-edit-page">{JSON.stringify(state)}</div>;
};

describe('DLS Data Publication Landing page', () => {
  const mockStore = configureStore([thunk]);
  let state: StateType;
  let user: UserEvent;
  let initialEntries: React.ComponentProps<
    typeof MemoryRouter
  >['initialEntries'];

  const renderComponent = (): RenderResult =>
    render(
      <Provider store={mockStore(state)}>
        <MemoryRouter initialEntries={initialEntries}>
          <QueryClientProvider client={new QueryClient()}>
            <Routes>
              <Route
                path={paths.landing.dlsDataPublicationLanding}
                element={<DLSDataPublicationLandingPage />}
              />
              <Route
                path={paths.landing.dlsDataPublicationLandingEdit}
                element={<MockEditPage />}
              />
            </Routes>
          </QueryClientProvider>
        </MemoryRouter>
      </Provider>
    );

  const users: DataPublicationUser[] = [
    {
      id: 1,
      contributorType: ContributorType.Creator,
      orderKey: '0',
      fullName: 'John Smith',
      user: {
        id: 1,
        name: 'John1',
        orcidId: '123456',
      },
      affiliations: [
        { id: 1, name: 'ABC Uni' },
        { id: 2, name: 'XYZ Org' },
      ],
    },
    {
      id: 2,
      contributorType: ContributorType.Creator,
      fullName: 'Jane Smith',
      orderKey: '2',
      user: {
        id: 1,
        name: 'John1',
        orcidId: 'https://orcid.org/234567',
      },
      affiliations: [],
    },
    {
      id: 3,
      contributorType: ContributorType.Creator,
      fullName: 'Jesse Smith',
      orderKey: '1',
    },
    {
      id: 4,
      contributorType: ContributorType.Creator,
      fullName: '',
    },
    {
      id: 3,
      contributorType: ContributorType.DataCollector,
      fullName: 'Joan Smith',
      orderKey: '2',
    },
  ];

  const investigationInstrument = [
    {
      id: 1,
      instrument: {
        id: 3,
        name: 'Beamline 1',
      },
    },
  ];

  const investigation = {
    id: 1,
    title: 'Title 1',
    name: 'Name 1',
    summary: 'foo bar',
    visitId: '1',
    doi: 'doi 1',
    size: 1,
    investigationInstruments: investigationInstrument,
    startDate: '2023-07-20',
    endDate: '2023-07-21',
  };

  let initialData: DataPublication;
  let initialDataCiteData: DataCiteDOI;

  beforeEach(() => {
    initialData = {
      id: 1,
      pid: 'doi 1',
      description: 'foo bar',
      title: 'Title',
      users: users,
      content: {
        id: 9,
        dataCollectionInvestigations: [
          {
            id: 8,
            investigation: investigation,
          },
        ],
      },
      type: { id: 13, name: 'User-defined' },
      relatedItems: [
        {
          id: 10,
          identifier: 'doi 2',
          relationType: DOIRelationType.HasVersion,
          createTime: '2024-01-03 12:00:00',
        },
        {
          id: 11,
          identifier: 'doi 3',
          relationType: DOIRelationType.IsSupplementedBy,
          createTime: '2024-01-02 12:00:00',
        },
        {
          id: 13,
          identifier: 'doi 5',
          relationType: DOIRelationType.HasVersion,
          createTime: '2024-01-04 12:00:00',
        },
        {
          id: 12,
          identifier: 'doi 4',
          relationType: DOIRelationType.HasVersion,
          createTime: '2024-01-03 12:00:00',
        },
      ],
      publicationDate: '2023-07-20',
      dates: [
        { id: 1, date: '2025-12-08', dateType: 'Issued' },
        { id: 2, date: '2024-11-19', dateType: 'Collected' },
      ],
    };

    initialDataCiteData = {
      id: '1',
      type: 'doi',
      attributes: {
        publisher: {
          name: '',
          publisherIdentifier: null,
          publisherIdentifierScheme: null,
          schemeUri: null,
        },
        publicationYear: 2025,
        dates: [
          { date: '2025-12-08', dateType: 'Issued', dateInformation: null },
          { date: '2024-11-19', dateType: 'Collected', dateInformation: null },
        ],
        types: {
          resourceType: '',
          resourceTypeGeneral: '',
        },
        rightsList: [],
        geoLocations: [],
        fundingReferences: [
          {
            funderName: 'funder 1',
            funderIdentifier: null,
            funderIdentifierType: null,
            schemeUri: null,
            awardUri: null,
            awardTitle: null,
            awardNumber: '',
          },
          {
            funderName: 'funder 2',
            funderIdentifier: null,
            funderIdentifierType: null,
            schemeUri: null,
            awardUri: null,
            awardTitle: null,
            awardNumber: '',
          },
        ],
        url: '',
        identifiers: [],
        creators: [],
        titles: [],
        subjects: [
          { subject: 'subject 1' },
          { subject: 'subject 2' },
          { subject: 'sample:sample 1' },
          { subject: 'sample:sample 2' },
          {
            subject: 'technique 1',
            schemeUri: 'http://purl.org/pan-science/PaNET/',
            valueUri: 'http://purl.org/pan-science/PaNET/1',
            subjectScheme:
              'Photon and Neutron Experimental Techniques (PaNET) ontology',
          },
          {
            subject: 'technique 2',
            schemeUri: 'http://purl.org/pan-science/PaNET/',
            valueUri: 'http://purl.org/pan-science/PaNET/2',
            subjectScheme:
              'Photon and Neutron Experimental Techniques (PaNET) ontology',
          },
        ],
        contributors: [],
        language: null,
        alternateIdentifiers: [],
        relatedIdentifiers: [
          {
            relatedIdentifier: 'doi 3',
            relationType: DOIRelationType.IsDocumentedBy,
            resourceTypeGeneral: DOIResourceType.Book,
            relatedIdentifierType: DOIIdentifierType.DOI,
            relatedMetadataScheme: null,
            schemeType: null,
            schemeUri: null,
          },
          {
            relatedIdentifier: 'non-url',
            relationType: DOIRelationType.IsSupplementedBy,
            resourceTypeGeneral: DOIResourceType.ComputationalNotebook,
            relatedIdentifierType: DOIIdentifierType.PURL,
            relatedMetadataScheme: null,
            schemeType: null,
            schemeUri: null,
          },
          {
            relatedIdentifier: 'https://example.com/part',
            relationType: DOIRelationType.HasPart,
            resourceTypeGeneral: DOIResourceType.Dataset,
            relatedIdentifierType: DOIIdentifierType.URL,
            relatedMetadataScheme: null,
            schemeType: null,
            schemeUri: null,
          },
          {
            relatedIdentifier: 'doi 4',
            relationType: DOIRelationType.HasVersion,
            resourceTypeGeneral: DOIResourceType.Dataset,
            relatedIdentifierType: DOIIdentifierType.DOI,
            relatedMetadataScheme: null,
            schemeType: null,
            schemeUri: null,
          },
        ],
        sizes: ['0.1 GB'],
        formats: [],
        version: '',
        descriptions: [],
        relatedItems: [],
        doi: '',
      },
      relationships: undefined,
    };

    state = JSON.parse(
      JSON.stringify({
        dgdataview: dgDataViewInitialState,
        dgcommon: { ...dGCommonInitialState, accessMethods: {} },
      })
    );
    state.dgdataview.landingPageLogo = 'DLS';

    initialEntries = [
      generatePath(paths.landing.dlsDataPublicationLanding, {
        dataPublicationId: '1',
      }),
    ];
    user = userEvent.setup();

    axios.get = vi
      .fn()
      .mockImplementation((url: string): Promise<Partial<AxiosResponse>> => {
        if (/\/datapublications$/.test(url)) {
          return Promise.resolve({
            data: [initialData],
          });
        } else if (/\/investigations$/.test(url)) {
          return Promise.resolve({
            data: [],
          });
        } else if (/\/datasets$/.test(url)) {
          return Promise.resolve({
            data: [],
          });
        } else if (/\/count$/.test(url)) {
          return Promise.resolve({
            data: 0,
          });
        } else if (/\/dois/.test(url)) {
          return Promise.resolve({
            data: { data: initialDataCiteData },
          });
        } else if (/\/queue\/.*\/allowed$/.test(url)) {
          return Promise.resolve({
            data: true,
          });
        } else if (/.*\/downloadType\/status$/.test(url)) {
          return Promise.resolve({
            data: {
              https: {
                idsUrl: 'https://example.ids.com',
                disabled: false,
                message: '',
                displayName: 'HTTPS',
                description: '',
              },
            },
          });
        } else {
          return Promise.reject(`Endpoint not mocked: ${url}`);
        }
      });

    vi.mocked(readSciGatewayToken).mockReturnValue({
      sessionId: 'abcdef',
      username: 'John1',
      token: '1234abcdef',
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders correctly', async () => {
    renderComponent();

    // renders branding correctly
    expect(
      await screen.findByRole('img', {
        name: 'doi_constants.branding.logo_alt_text',
      })
    ).toHaveAttribute(
      'src',
      expect.stringMatching(/(.*)DLS-logo-white-text\.png/)
    );

    // displays doi + link correctly
    expect(
      await screen.findByText('datapublications.concept datapublications.pid')
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: 'DOI doi 1' })
    ).toHaveAttribute('href', 'https://doi.org/doi 1');

    expect(
      screen.getByText('datapublications.latest_version datapublications.pid')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'DOI doi 5' })).toHaveAttribute(
      'href',
      'https://doi.org/doi 5'
    );

    expect(screen.getByText('2023-07-20')).toBeInTheDocument();
    expect(screen.getByText('Title')).toBeInTheDocument();
    expect(screen.getByText('foo bar')).toBeInTheDocument();
    expect(
      screen.getByText('doi_constants.publisher.name')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'doi_constants.license.name' })
    ).toHaveAttribute('href', 'doi_constants.license.url');
    expect(screen.getByText('User-defined')).toBeInTheDocument();

    expect(
      await screen.findByTestId('landing-dataPublication-user-0')
    ).toHaveTextContent(
      'datapublications.principal_investigator: John Smith(ABC Uni, XYZ Org)'
    );
    expect(
      within(screen.getByTestId('landing-dataPublication-user-0')).getByTestId(
        'landing-dataPublication-orcidId-link'
      )
    ).toHaveAttribute('href', 'https://orcid.org/123456');
    expect(
      await screen.findByTestId('landing-dataPublication-user-1')
    ).toHaveTextContent(`${ContributorType.Creator}: Jesse Smith`);
    expect(
      await screen.findByTestId('landing-dataPublication-user-2')
    ).toHaveTextContent(`${ContributorType.Creator}: Jane Smith`);
    expect(
      await screen.findByTestId('landing-dataPublication-user-3')
    ).toHaveTextContent('datapublications.local_contact: Joan Smith');

    expect(
      screen.getByRole('link', { name: 'technique 1' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'technique 2' })
    ).toBeInTheDocument();

    expect(screen.getByText('subject 1, subject 2')).toBeInTheDocument();

    expect(screen.getByText('sample 1, sample 2')).toBeInTheDocument();

    expect(screen.getByText('funder 1, funder 2'));

    // two citation formatters
    expect(
      screen.getByText(
        'datapublications.latest_version datapublications.details.citation_formatter.label'
      )
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        'datapublications.concept datapublications.details.citation_formatter.label'
      )
    ).toBeInTheDocument();
  });

  it('renders correctly if info is missing', async () => {
    initialData.description = undefined;
    initialData.users = undefined;
    initialData.publicationDate = undefined;
    initialData.type = undefined;
    initialDataCiteData.attributes.subjects = [];
    initialDataCiteData.attributes.fundingReferences = [];
    renderComponent();

    // displays doi + link correctly
    expect(
      await screen.findByRole('link', { name: 'DOI doi 1' })
    ).toHaveAttribute('href', 'https://doi.org/doi 1');

    expect(
      screen.getByText('doi_constants.no_description')
    ).toBeInTheDocument();

    expect(screen.queryByText('datapublications.details.users')).toBeNull();
    expect(
      screen.queryByText('datapublications.details.techniques')
    ).toBeNull();
    expect(screen.queryByText('datapublications.details.subjects')).toBeNull();
    expect(screen.queryByText('datapublications.details.samples')).toBeNull();
    expect(screen.queryByText('datapublications.details.funders')).toBeNull();
  });

  it('renders correctly whilst loading', async () => {
    renderComponent();

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(
      screen.queryByText('doi_constants.publisher.name')
    ).not.toBeInTheDocument();
  });

  it('renders edit button if the user is minter & clicking it takes you to the edit page', async () => {
    renderComponent();

    await user.click(
      await screen.findByRole('button', {
        name: 'datapublications.edit.edit_label',
      })
    );

    expect(screen.getByTestId('mock-edit-page')).toHaveTextContent(
      '{"fromEdit":true}'
    );
  });

  it('renders download button & clicking it opens download dialogue', async () => {
    renderComponent();

    // need to wait for fetching of /queue/allowed
    await waitFor(
      () =>
        expect(
          screen.getByRole('button', {
            name: 'buttons.queue_data_collection',
          })
        ).not.toBeDisabled(),
      { timeout: 5_000 }
    );

    await user.click(
      screen.getByRole('button', {
        name: 'buttons.queue_data_collection',
      })
    );

    await screen.findByRole('dialog', {
      name: 'downloadConfirmDialog.dialog_title',
    });
  });

  it('renders version panel when showing a concept DOI & does not show edit button if user is not the minter', async () => {
    vi.mocked(readSciGatewayToken).mockReturnValueOnce({
      sessionId: 'abcdef',
      username: 'Jane2',
      token: '1234abcdef',
    });
    renderComponent();

    expect(
      screen.queryByRole('button', { name: 'datapublications.edit.edit_label' })
    ).not.toBeInTheDocument();

    await user.click(
      await screen.findByRole('button', {
        name: 'datapublications.details.version_panel_label',
      })
    );
    const versionPanel = await screen.findByRole('region', {
      name: 'datapublications.details.version_panel_label',
    });
    expect(versionPanel).toBeInTheDocument();

    expect(
      within(versionPanel).getByRole('link', { name: 'DOI doi 2' })
    ).toHaveAttribute('href', 'https://doi.org/doi 2');
    expect(
      within(versionPanel).queryByRole('link', { name: 'DOI doi 3' })
    ).not.toBeInTheDocument();
    expect(
      within(versionPanel).getByRole('link', { name: 'DOI doi 4' })
    ).toHaveAttribute('href', 'https://doi.org/doi 4');
    expect(
      within(versionPanel).getByRole('link', { name: 'DOI doi 5' })
    ).toHaveAttribute('href', 'https://doi.org/doi 5');
  });

  it('renders related identifiers panel', async () => {
    renderComponent();

    await user.click(
      await screen.findByRole(
        'button',
        {
          name: 'datapublications.details.related_identifiers_panel_label',
        },
        { timeout: 10_000 }
      )
    );
    const relatedIdentifiersPanel = await screen.findByRole('region', {
      name: 'datapublications.details.related_identifiers_panel_label',
    });
    expect(relatedIdentifiersPanel).toBeInTheDocument();

    expect(
      within(relatedIdentifiersPanel).getByRole('link', { name: 'DOI doi 3' })
    ).toHaveAttribute('href', 'https://doi.org/doi 3');
    expect(
      within(relatedIdentifiersPanel).queryByRole('link', { name: 'DOI doi 4' })
    ).not.toBeInTheDocument();
    expect(
      within(relatedIdentifiersPanel).getByRole('link', {
        name: 'https://example.com/part',
      })
    ).toHaveAttribute('href', 'https://example.com/part');
    expect(
      within(relatedIdentifiersPanel).getByText('non-url')
    ).toBeInTheDocument();
  });

  it('renders a version DOI correctly & does not show the edit button', async () => {
    initialData.relatedItems = [
      {
        id: 10,
        identifier: 'doi 2',
        relationType: DOIRelationType.IsVersionOf,
        createTime: '2024-01-01 12:00:00',
      },
      {
        id: 11,
        identifier: 'doi 3',
        relationType: DOIRelationType.IsSupplementedBy,
        createTime: '2024-01-02 12:00:00',
      },
    ];
    renderComponent();

    expect(
      await screen.findByRole('link', { name: 'DOI doi 1' })
    ).toHaveAttribute('href', 'https://doi.org/doi 1');

    expect(
      screen.queryByRole('button', { name: 'datapublications.edit.edit_label' })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: 'datapublications.details.version_panel_label',
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByText('datapublications.details.citation_formatter.label')
    ).toBeInTheDocument();

    expect(
      screen.getByText('datapublications.concept datapublications.pid')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'DOI doi 2' })).toHaveAttribute(
      'href',
      'https://doi.org/doi 2'
    );
    expect(
      screen.queryByRole('link', { name: 'DOI doi 3' })
    ).not.toBeInTheDocument();
  });

  it('renders a session DOI correctly & shows as closed (closed label, publish button, disabled download button) when unpublished', async () => {
    initialData.type = { id: 1, name: 'Investigation' };
    initialData.publicationDate = null;
    // check we don't render related identifiers panel if we have none
    initialDataCiteData.attributes.relatedIdentifiers = [];
    initialDataCiteData.attributes.relatedItems = [
      {
        titles: [
          {
            title: 'Instrument 1',
          },
        ],
        relationType: DOIRelationType.IsCollectedBy,
        relatedItemType: DOIResourceType.Instrument,
      },
      {
        titles: [
          {
            title: 'Instrument 2',
          },
        ],
        relationType: DOIRelationType.IsCollectedBy,
        relatedItemType: DOIResourceType.Instrument,
      },
    ];
    // check we can handle missing sizes
    initialDataCiteData.attributes.sizes = [];
    renderComponent();

    // info panel contents
    expect(
      await screen.findByRole('link', { name: 'DOI doi 1' })
    ).toHaveAttribute('href', 'https://doi.org/doi 1');
    expect(
      await screen.findByText('Instrument 1, Instrument 2')
    ).toBeInTheDocument();
    expect(await screen.findByText(/Issued: 2025-12-08/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/Collected: 2024-11-19/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Investigation')).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: 'datapublications.edit.edit_label' })
    ).not.toBeInTheDocument();
    expect(screen.getByText('datapublications.closed')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'datapublications.publish.publish_label',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'datapublications.publish.publish_label',
      })
    ).toBeInTheDocument();
    // expect download button to be disabled when unpublished
    expect(
      screen.getByRole('button', {
        name: 'buttons.queue_data_collection',
      })
    ).toBeDisabled();

    expect(
      screen.queryByRole('button', {
        name: 'datapublications.details.version_panel_label',
      })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', {
        name: 'datapublications.details.related_identifiers_panel_label',
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByText('datapublications.details.citation_formatter.label')
    ).toBeInTheDocument();

    // expect structured data
    // eslint-disable-next-line testing-library/no-node-access
    expect(document.getElementById('dataPublication-1')).not.toBeNull();
  });

  it('session DOI page shows as open (no publish button, open label, enabled download button) when publication date is set ', async () => {
    initialData.type = { id: 1, name: 'Investigation' };
    initialData.publicationDate = '2025-12-15';
    initialDataCiteData.attributes.relatedItems = [
      {
        titles: [
          {
            title: 'Instrument 1',
          },
        ],
        relationType: DOIRelationType.IsCollectedBy,
        relatedItemType: DOIResourceType.Instrument,
      },
    ];
    renderComponent();

    // check page loaded
    expect(await screen.findByText('Instrument 1')).toBeInTheDocument();
    // should load related identifiers panel as it's not empty
    expect(
      screen.getByRole('button', {
        name: 'datapublications.details.related_identifiers_panel_label',
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: 'datapublications.publish.publish_label',
      })
    ).not.toBeInTheDocument();
    expect(screen.getByText('datapublications.open')).toBeInTheDocument();
    // expect download button to be enabled when published
    expect(
      screen.getByRole('button', {
        name: 'buttons.queue_data_collection',
      })
    ).not.toBeDisabled();
  });

  it('displays content table when tab is clicked', async () => {
    renderComponent();

    await user.click(
      await screen.findByRole('tab', {
        name: 'datapublications.content_tab_label',
      })
    );

    expect(
      await screen.findByRole('tabpanel', {
        name: 'datapublications.content_tab_label',
      })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('tablist', {
        name: 'datapublications.content_tab_entity_tabs_aria_label',
      })
    ).toBeInTheDocument();
  });

  it('renders structured data correctly for concept DOI', async () => {
    initialData.relatedItems = [
      {
        id: 10,
        identifier: 'doi 1',
        relationType: DOIRelationType.HasPart,
        createTime: '2024-01-01 12:00:00',
      },
      {
        id: 11,
        identifier: 'doi 2',
        relationType: DOIRelationType.IsPartOf,
        createTime: '2024-01-01 12:00:00',
      },
    ];
    renderComponent();

    expect(
      await screen.findByTestId('landing-dataPublication-user-0')
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('landing-dataPublication-techniques-label')
    ).toBeInTheDocument();

    // eslint-disable-next-line testing-library/no-node-access
    expect(document.getElementById('dataPublication-1')).toMatchInlineSnapshot(`
      <script
        id="dataPublication-1"
        type="application/ld+json"
      >
        {"@context":"http://schema.org","@type":"Dataset","@id":"https://doi.org/doi 1","url":"https://doi.org/doi 1","identifier":"doi 1","name":"Title","description":"foo bar","keywords":["subject 1","subject 2","sample 1","sample 2",{"name":"technique 1","identifier":"http://purl.org/pan-science/PaNET/1","url":"http://purl.org/pan-science/PaNET/1","inDefinedTermSet":"http://purl.org/pan-science/PaNET/"},{"name":"technique 2","identifier":"http://purl.org/pan-science/PaNET/2","url":"http://purl.org/pan-science/PaNET/2","inDefinedTermSet":"http://purl.org/pan-science/PaNET/"}],"publisher":{"@type":"Organization","url":"doi_constants.publisher.url","name":"doi_constants.publisher.name","logo":"doi_constants.publisher.logo","contactPoint":{"@type":"ContactPoint","contactType":"customer service","email":"doi_constants.publisher.email","url":"doi_constants.publisher.url"}},"creator":[{"@type":"Person","name":"John Smith","sameAs":"https://orcid.org/123456","affiliation":[{"name":"ABC Uni"},{"name":"XYZ Org"}]},{"@type":"Person","name":"Jesse Smith"},{"@type":"Person","name":"Jane Smith","sameAs":"https://orcid.org/234567"}],"contributor":[{"@type":"Person","name":"Joan Smith"}],"includedInDataCatalog":{"@type":"DataCatalog","url":"doi_constants.content_url"},"license":{"@type":"URL","url":"doi_constants.license.url","name":"doi_constants.license.name"},"isAccessibleForFree":true,"hasPart":["doi 1"],"isPartOf":["doi 2"]}
      </script>
    `);
  });

  it('does not render structured data for version dois', async () => {
    initialData.relatedItems = [
      {
        id: 10,
        identifier: 'doi 2',
        relationType: DOIRelationType.IsVersionOf,
        createTime: '2024-01-01 12:00:00',
      },
    ];

    renderComponent();

    expect(
      await screen.findByTestId('landing-dataPublication-user-0')
    ).toBeInTheDocument();
    expect(
      await screen.findByTestId('landing-dataPublication-techniques-label')
    ).toBeInTheDocument();

    // eslint-disable-next-line testing-library/no-node-access
    expect(document.getElementById('dataPublication-1')).toBeNull();
  });
});
