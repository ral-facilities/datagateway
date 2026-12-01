import {
  Button,
  CircularProgress,
  Dialog,
  Grid,
  Typography,
} from '@mui/material';
import { MutationStatus } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { DOIResponse } from '../app.types';

import DialogContent from '../dialogContent.component';
import DialogTitle from '../dialogTitle.component';
import Mark from '../mark.component';

interface DOIConfirmDialogProps {
  open: boolean;
  mintingStatus: MutationStatus;
  data: DOIResponse | undefined;
  error: AxiosError<{
    detail: { msg: string }[] | string;
  }> | null;

  setClose: () => void;
}

const DOIConfirmDialog: React.FC<DOIConfirmDialogProps> = (
  props: DOIConfirmDialogProps
) => {
  const { open, mintingStatus, data, error, setClose } = props;

  const isMintError = mintingStatus === 'error';

  const isMintSuccess = mintingStatus === 'success';

  const isMintLoading = mintingStatus === 'loading';

  const [t] = useTranslation();

  return (
    <Dialog
      onClose={(_event) => {
        if (isMintError) {
          setClose();
        }
      }}
      open={open}
      fullWidth={true}
      maxWidth={'sm'}
    >
      <div>
        <DialogTitle
          {...(isMintError
            ? {
                onClose: () => setClose(),
                closeAriaLabel: t(
                  'DOIConfirmDialog.close_aria_label'
                ) satisfies string,
              }
            : { onClose: undefined })}
        >
          {t('DOIConfirmDialog.dialog_title')}
        </DialogTitle>
        <DialogContent>
          <Grid
            container
            spacing={4}
            direction="column"
            alignItems="center"
            justifyContent="center"
            style={{ paddingBottom: '25px' }}
          >
            <Grid item xs>
              {isMintSuccess ? (
                <Mark size={100} visible colour="#3e863e" />
              ) : isMintError ? (
                <Mark visible isCross size={100} colour="#a91b2e" />
              ) : isMintLoading ? (
                <CircularProgress size={100} color="secondary" />
              ) : null}
            </Grid>

            {isMintSuccess ? (
              <Grid item xs style={{ textAlign: 'center' }}>
                <Typography>{t('DOIConfirmDialog.mint_success')}</Typography>
              </Grid>
            ) : isMintError ? (
              <Grid item xs style={{ textAlign: 'center' }}>
                <Typography>{t('DOIConfirmDialog.mint_error')}</Typography>
              </Grid>
            ) : (
              <Grid item xs style={{ textAlign: 'center' }}>
                <Typography>{t('DOIConfirmDialog.mint_loading')}</Typography>
              </Grid>
            )}

            {isMintSuccess && data && (
              <Grid item xs>
                <Typography>
                  {`${t('DOIConfirmDialog.concept_doi_label')}: ${
                    data.concept.attributes.doi
                  }`}
                </Typography>
                <Typography>
                  {`${t('DOIConfirmDialog.version_doi_label')}: ${
                    data.version.attributes.doi
                  }`}
                </Typography>
              </Grid>
            )}

            {isMintError && error && (
              <Grid item xs>
                <Typography>
                  {`${t('DOIConfirmDialog.error_label')}: 
                    ${
                      error.response?.data?.detail
                        ? typeof error.response.data.detail === 'string'
                          ? error.response.data.detail
                          : error.response.data.detail[0].msg
                        : error.message
                    }`}
                </Typography>
              </Grid>
            )}

            {isMintSuccess && data && (
              <Grid item xs>
                <Button
                  component={Link}
                  to={`/browse/dataPublication/${data.version.data_publication_id}`}
                  variant="contained"
                  color="primary"
                >
                  {t('DOIConfirmDialog.view_data_publication')}
                </Button>
              </Grid>
            )}
          </Grid>
        </DialogContent>
      </div>
    </Dialog>
  );
};

export default DOIConfirmDialog;
