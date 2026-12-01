import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RenderResult, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios, { AxiosResponse } from 'axios';
import * as React from 'react';
import { ContributorType, User } from '../app.types';
import * as parseTokens from '../parseTokens';
import CreatorsAndContributors from './creatorsAndContributors.component';

vi.mock('loglevel');

const createTestQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
    // silence react-query errors
    logger: {
      log: console.log,
      warn: console.warn,
      error: vi.fn(),
    },
  });

describe('Creators and contributors component', () => {
  let user: ReturnType<typeof userEvent.setup>;

  let props: React.ComponentProps<typeof CreatorsAndContributors>;

  let mockUser: User;

  const TestComponent: React.FC = () => {
    const [selectedUsers, changeSelectedUsers] = React.useState(
      props.selectedUsers
    );

    return (
      <QueryClientProvider client={createTestQueryClient()}>
        <CreatorsAndContributors
          {...props}
          selectedUsers={selectedUsers}
          changeSelectedUsers={changeSelectedUsers}
        />
      </QueryClientProvider>
    );
  };

  const renderComponent = (): RenderResult => render(<TestComponent />);

  beforeEach(() => {
    user = userEvent.setup();

    vi.spyOn(parseTokens, 'readSciGatewayToken').mockReturnValue({
      username: '1',
      sessionId: 'abcdef',
    });

    props = {
      selectedUsers: [
        {
          id: 1,
          name: '1',
          fullName: 'User 1',
          email: 'user1@example.com',
          affiliation: 'Example Uni',
          contributor_type: ContributorType.Creator,
        },
        {
          id: 2,
          name: '2',
          givenName: 'User',
          familyName: '2',
          email: 'user2@example.com',
          affiliation: 'Example 2 Uni',
          contributor_type: ContributorType.Creator,
        },
      ],
      changeSelectedUsers: vi.fn(),
      doiMinterUrl: 'example.com',
      disabled: false,
      localContactRole: 'local_contact|DataCollector',
      showErrors: false,
      disableContributors: false,
    };

    mockUser = {
      id: 3,
      name: '3',
      email: 'user3@example.com',
      affiliation: 'Example 3 Uni',
    };

    axios.get = vi
      .fn()
      .mockImplementation((url: string): Promise<Partial<AxiosResponse>> => {
        if (/\/user\/\d/.test(url)) {
          return Promise.resolve({
            data: mockUser,
          });
        } else {
          return Promise.reject(`Endpoint not mocked: ${url}`);
        }
      });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should let the user delete users (but not delete the logged in user)', async () => {
    renderComponent();

    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(2);
    expect(
      screen.getByRole('cell', { name: 'user2@example.com' })
    ).toBeInTheDocument();

    const userDeleteButtons = screen.getAllByRole('button', {
      name: 'DOIGenerationForm.delete_creator',
    });
    expect(userDeleteButtons[0]).toBeDisabled();

    await user.click(userDeleteButtons[1]);

    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1)
    ).toHaveLength(1);
    expect(
      screen.getByRole('cell', { name: 'Example Uni' })
    ).toBeInTheDocument();
  });

  it('should let the user add creators (but not duplicate users or if checkUser fails)', async () => {
    renderComponent();
    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(2);

    await user.type(
      screen.getByRole('textbox', { name: 'DOIGenerationForm.username' }),
      '3'
    );

    await user.click(
      screen.getByRole('button', { name: 'DOIGenerationForm.add_creator' })
    );

    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(3);
    expect(screen.getByRole('cell', { name: '3' })).toBeInTheDocument();
    expect(screen.getAllByRole('cell', { name: 'Creator' }).length).toBe(3);

    // test errors on duplicate user
    await user.type(
      screen.getByRole('textbox', { name: 'DOIGenerationForm.username' }),
      '3'
    );

    await user.click(
      screen.getByRole('button', { name: 'DOIGenerationForm.add_creator' })
    );

    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(3);
    expect(screen.getByText('Cannot add duplicate user')).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'DOIGenerationForm.username' })
    ).toHaveValue('');

    // test errors with various API error responses
    vi.mocked(axios.get).mockRejectedValueOnce({
      response: {
        data: { detail: 'error msg' },
        status: 404,
      },
    });

    await user.type(
      screen.getByRole('textbox', { name: 'DOIGenerationForm.username' }),
      '4'
    );

    await user.click(
      screen.getByRole('button', { name: 'DOIGenerationForm.add_creator' })
    );

    expect(await screen.findByText('error msg')).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(3);

    vi.mocked(axios.get).mockRejectedValue({
      response: { data: { detail: [{ msg: 'error msg 2' }] }, status: 404 },
    });
    await user.click(
      screen.getByRole('button', { name: 'DOIGenerationForm.add_creator' })
    );

    expect(await screen.findByText('error msg 2')).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(3);

    vi.mocked(axios.get).mockRejectedValueOnce({
      response: { status: 422 },
    });
    await user.click(
      screen.getByRole('button', { name: 'DOIGenerationForm.add_creator' })
    );

    expect(await screen.findByText('Error')).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(3);
  });

  it('should let the user add contributors & select their contributor type', async () => {
    props.showErrors = true;
    renderComponent();
    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(2);

    await user.type(
      screen.getByRole('textbox', { name: 'DOIGenerationForm.username' }),
      '3'
    );

    await user.click(
      screen.getByRole('button', { name: 'DOIGenerationForm.add_contributor' })
    );

    expect(
      within(
        screen.getByRole('table', {
          name: 'DOIGenerationForm.creators_and_contributors',
        })
      )
        .getAllByRole('row')
        .slice(1) // ignores the header row
    ).toHaveLength(3);
    expect(screen.getByRole('cell', { name: '3' })).toBeInTheDocument();

    expect(
      screen.getByRole('combobox', {
        name: 'DOIGenerationForm.creator_type',
      })
    ).toBeInTheDocument();

    // should be in an error state as no role is selected
    expect(
      screen.getByRole('combobox', {
        name: 'DOIGenerationForm.creator_type',
      })
    ).toHaveClass('Mui-error');

    await user.click(
      screen.getByRole('combobox', {
        name: 'DOIGenerationForm.creator_type',
      })
    );
    const selectedRole = await screen.findByRole('option', { name: 'Editor' });
    expect(
      screen.queryByRole('option', { name: 'DataCollector' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Creator' })
    ).not.toBeInTheDocument();
    await user.click(selectedRole);

    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(
      screen.getByRole('combobox', {
        name: 'DOIGenerationForm.creator_type',
      })
    ).not.toHaveClass('Mui-error');
    // check that the option is actually selected in the table even after the menu closes
    expect(screen.getByText('Editor')).toBeInTheDocument();
  });

  it('should disable all fields/buttons when disabled is true', () => {
    props.disabled = true;
    props.selectedUsers = [
      {
        id: 1,
        name: '1',
        fullName: 'User 1',
        contributor_type: ContributorType.Sponsor,
      },
    ];
    vi.spyOn(console, 'error').mockImplementation((...vars) => {
      if (
        vars.some((x) =>
          x.includes(
            'You are providing a disabled `button` child to the Tooltip component.'
          )
        )
      ) {
        // do nothing, expected error, should not occur un MUIv9.4
      } else {
        console.error(...vars);
      }
    });
    renderComponent();

    expect(
      screen.getByRole('textbox', { name: 'DOIGenerationForm.username' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', {
        name: 'DOIGenerationForm.add_creator',
      })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', {
        name: 'DOIGenerationForm.add_contributor',
      })
    ).toBeDisabled();

    expect(
      screen.getByRole('combobox', {
        name: 'DOIGenerationForm.creator_type',
      })
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('should show loading spinner if no users provided (as there should always be at least the Minter once it has loaded)', () => {
    props.selectedUsers = [];
    vi.spyOn(console, 'error').mockImplementation((...vars) => {
      if (
        vars.some((x) =>
          x.includes(
            'You are providing a disabled `button` child to the Tooltip component.'
          )
        )
      ) {
        // do nothing, expected error, should not occur un MUIv9.4
      } else {
        console.error(...vars);
      }
    });
    renderComponent();

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });
});
