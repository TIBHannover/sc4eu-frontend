import React, { useEffect } from 'react';
import { useGetRemovedTerms, useGetTerms } from './hooks/useGetTerms';
import VocabularyMainTable from './components/VocabularyMainTable';
import { useGetDiscussion } from './hooks/useGetDiscussion';
import { useUpdateDiscussion } from './hooks/useUpdateDiscussion';
import { useDeleteDiscussion } from './hooks/useDeleteDiscussion';
import PropTypes from 'prop-types';

/**
 * `AddVocabulary` is a React component that renders the main table for displaying vocabulary terms.
 * It utilizes the `useGetTerms` custom hook to fetch terms from an external source.
 * The fetched terms, along with loading and error states, are passed as props to the `VocabularyMainTable` component.
 *
 * @param {Object} props
 * @param {Object} props.currentUser - Current user object
 * @param {string} [props.termUuid] - Optional term identifier from the URL, used to auto-open the term detail modal
 * @param {string} [props.voteUuid] - Optional vote identifier from the URL, used to auto-open the active consensus modal
 * @returns {JSX.Element} The `VocabularyMainTable` component populated with the fetched terms and states.
 */
export default function AddVocabulary({ currentUser, termUuid, voteUuid }) {
    // Destructuring the object returned by useGetTerms to extract data and states.
    const { data: fetchedTerms = [], refetch, isError: isLoadingTermsError, isFetching: isFetchingTerms, isLoading: isLoadingTerms } = useGetTerms();
    const { data: fetchedRemovedTerms = [], isLoading: isLoadingRemovedTerms } = useGetRemovedTerms();
    const { data: fetchedDiscussion = [], refetch: refetchDiscussion } = useGetDiscussion({ enabled: true });

    useEffect(() => {
        refetchDiscussion();
    }, [refetchDiscussion]);
    const { mutateAsync: updateDiscussion } = useUpdateDiscussion();
    const { mutateAsync: deleteDiscussion } = useDeleteDiscussion();
    let allTermsDiscussion = fetchedDiscussion || [];

    const handleSaveDiscussion = async newDiscussion => {
        allTermsDiscussion = await updateDiscussion(newDiscussion);
    };

    const handleDeleteDiscussion = async resourceId => {
        allTermsDiscussion = await deleteDiscussion(resourceId);
    };

    //Read discussion json from github
    return (
        <VocabularyMainTable
            isLoadingTerms={isLoadingTerms}
            terms={fetchedTerms}
            removedTerms={fetchedRemovedTerms}
            isLoadingRemovedTerms={isLoadingRemovedTerms}
            isLoadingTermsError={isLoadingTermsError}
            refetch={refetch}
            isFetchingTerms={isFetchingTerms}
            discussions={allTermsDiscussion}
            handleSaveDiscussion={handleSaveDiscussion}
            handleDeleteDiscussion={handleDeleteDiscussion}
            currentUser={currentUser}
            termUuid={termUuid}
            voteUuid={voteUuid}
        />
    );
}

AddVocabulary.propTypes = {
    currentUser: PropTypes.object.isRequired,
    termUuid: PropTypes.string,
    voteUuid: PropTypes.string
};
