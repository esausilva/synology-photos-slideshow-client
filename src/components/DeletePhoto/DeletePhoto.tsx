import { toast } from 'react-toastify';
import { IconTrash } from '~/components/icons/IconTrash';
import { showErrorToast } from '~/components/Toast/ErrorToast';
import { useSlideshowMetadata } from '~/contexts/SlideshowMetadataContext';
import { deletePhotos, extractPhotoPath } from '~/utils/photos';
import styles from './DeletePhoto.module.css';

interface DeletePhotoProps {
  slide: string;
  deleteSlide: () => void;
}

export function DeletePhoto({ slide, deleteSlide }: DeletePhotoProps) {
  const { apiBaseUrl, signalRConnectionId } = useSlideshowMetadata();

  const handleClick = async (): Promise<void> => {
    try {
      const photoPath = extractPhotoPath(slide, apiBaseUrl);
      const unmatchedPhotos = await deletePhotos(
        apiBaseUrl,
        [photoPath],
        signalRConnectionId,
      );
      if (unmatchedPhotos.has(photoPath)) {
        throw new Error('The API did not delete the requested photo.');
      }

      toast.success('Photo deleted successfully.');
      deleteSlide();
    } catch (error) {
      showErrorToast('Failed to delete photo.');
      console.error('Error deleting photo:', error);
    }
  };

  return (
    <button type="button" onClick={handleClick} className={styles.deleteButton}>
      <IconTrash />
    </button>
  );
}
